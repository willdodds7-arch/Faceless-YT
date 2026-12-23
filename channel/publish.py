"""Upload a reviewed episode as private videos, then schedule them all once every file is in place."""
import hashlib
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

from .checks import ORDER, STORY_NOTICE, check_episode
from .youtube import UPLOAD, YouTubeError

EDUCATION = "27"
TAG_LIMIT = 500


def _read(folder, name):
    return json.loads((Path(folder) / f"{name}.json").read_text(encoding="utf-8"))


def _tags(tags):
    """YouTube counts commas, and the quotes it adds around tags with spaces."""
    size = sum(len(t) + (2 if " " in t else 0) for t in tags) + len(tags) - 1
    if size > TAG_LIMIT:
        raise YouTubeError(f"tags take {size} characters and YouTube allows {TAG_LIMIT}")
    return tags


def plan(episode, build, first, only=None):
    """What will be uploaded: the long video at `first`, then one Short a day at the same time. Or `only` one Short, at `first`."""
    episode, build = Path(episode), Path(build)
    metadata, script, measured = _read(episode, "metadata"), _read(episode, "script"), _read(episode, "qc")
    number = episode.name[:3]
    items = [{"name": "long", "title": metadata["title"], "description": metadata["description"], "sha256": measured["long"]["sha256"]}]
    stories = {line["id"] for line in script["lines"] if line["kind"] == "story"}
    for short, facts in zip(script["shorts"], measured["shorts"], strict=True):
        text = f"From the full episode on this channel: {metadata['title']}\n\nSources are listed under that video.\n\n"
        if stories & set(short["line_ids"]):
            text += f"{STORY_NOTICE} "
        text += metadata["narration_notice"]
        items.append({"name": short["id"], "title": short["title"], "description": text, "sha256": facts["sha256"]})
    if only:
        items = [item for item in items[1:] if item["name"] == only]
        if not items:
            raise YouTubeError(f"the episode has no Short called {only}")
    for day, item in enumerate(items):
        path = build / f"{item['name']}.mp4"
        if not path.is_file():
            raise YouTubeError(f"{path} is missing")
        if hashlib.sha256(path.read_bytes()).hexdigest() != item["sha256"]:
            raise YouTubeError(f"{path.name} is not the file that was measured and reviewed")
        item["path"] = path
        item["place"] = f"loadpath-{number}-{item['name']}"
        item["marker"] = f"{item['place']}-{item['sha256'][:10]}"
        item["publish_at"] = (first + timedelta(days=day)).astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
        item["snippet"] = {"title": item["title"], "description": item["description"], "categoryId": EDUCATION,
                           "tags": _tags(metadata["tags"] + [item["marker"]]), "defaultLanguage": "en", "defaultAudioLanguage": "en"}
        item["status"] = {"privacyStatus": "private", "selfDeclaredMadeForKids": False,
                          "containsSyntheticMedia": metadata["contains_realistic_ai_scenes"]}
    return items


def hold(youtube, videos):
    """Take the publish time off private videos. They stay on the channel, private, and nothing is deleted."""
    videos = list(videos)
    for video in videos:
        if video["status"]["privacyStatus"] != "private":
            raise YouTubeError(f"{video['id']} is already public, so it cannot be held back")
    for video in videos:
        if video["status"].get("publishAt"):
            kept = {key: video["status"][key] for key in ("selfDeclaredMadeForKids", "containsSyntheticMedia") if key in video["status"]}
            youtube.call("PUT", "videos", {"id": video["id"], "status": kept | {"privacyStatus": "private"}}, part="status")
            youtube.wait_until_scheduled(video["id"], None)
            print(f"held back {video['id']}: {video['snippet']['title']}")


def uploads_of(episode, youtube):
    """Every upload on the channel that carries one of this episode's marker tags."""
    marker = f"loadpath-{Path(episode).name[:3]}-"
    return [video for video in youtube.recent_uploads() if any(tag.startswith(marker) for tag in video["snippet"].get("tags", []))]


def publish(episode, build, first, youtube, now=None, only=None, replace=False):
    """Safe to run again: a video already uploaded is found by its marker tag and not sent twice.

    The marker names the exact file. If the channel holds another version of a video, nothing happens unless `replace` is set,
    which holds the old version back once the new one is ready.

    `only` adds one Short to an episode that is already scheduled or public, and touches nothing else.
    """
    episode, build = Path(episode), Path(build)
    if first.tzinfo is None:
        raise YouTubeError("the publish time needs a time zone, such as 2027-01-07T15:00:00Z")
    if first < (now or datetime.now(timezone.utc)) + timedelta(hours=2):
        raise YouTubeError("the publish time must be at least two hours away")
    if _read(episode, "state")["status"] not in (ORDER[3:] if only else ["video_passed"]):
        raise YouTubeError("only an episode whose status is video_passed can be published")
    problems = check_episode(episode)
    if problems:
        raise YouTubeError("the episode does not pass its checks\n" + "\n".join(problems))

    if only:
        published, names = _read(episode, "published"), [short["id"] for short in _read(episode, "script")["shorts"]]
        if names[len(published["shorts"]):] != [only]:
            raise YouTubeError(f"{only} is not the one Short still missing from published.json")
    items = plan(episode, build, first, only)
    held = {tag: video for video in uploads_of(episode, youtube) for tag in video["snippet"]["tags"]}
    found = {item["marker"]: held.get(item["marker"]) for item in items}
    current = {video["id"] for video in found.values() if video}
    # A whole new version replaces every older video of the episode, even a Short it no longer has.
    old = {video["id"]: video for tag, video in held.items() if video["id"] not in current and (
        not only or tag == items[0]["place"] or tag.startswith(items[0]["place"] + "-"))}
    for video in [*filter(None, found.values()), *old.values()]:
        if video["status"]["privacyStatus"] != "private":
            raise YouTubeError(f"{video['id']} is already public, so nothing was changed")
    for item in items:
        item["id"] = found[item["marker"]] and found[item["marker"]]["id"]
    if old and not replace:
        raise YouTubeError(f"another version is already uploaded ({', '.join(old)}), so nothing was changed. Use --replace")
    for item in items:
        if not item["id"]:
            item["id"] = youtube.upload_video(item["path"], {"snippet": item["snippet"], "status": item["status"]})
            print(f"uploaded {item['name']}: {item['id']}")

    for item in items:
        youtube.wait_until_processed(item["id"])
        captions = youtube.call("GET", "captions", part="snippet", videoId=item["id"])["items"]
        if not any(c["snippet"]["trackKind"].lower() != "asr" for c in captions):
            _captions(youtube, item["id"], build / f"{item['name']}.srt")
    if not only:
        youtube.call("POST", "thumbnails/set", (build / "thumbnail.jpg").read_bytes(), base=UPLOAD,
                     content_type="image/jpeg", videoId=items[0]["id"])

    hold(youtube, old.values())
    # Last, so that nothing can go public with a part missing.
    for item in items:
        youtube.call("PUT", "videos", {"id": item["id"], "status": item["status"] | {"publishAt": item["publish_at"]}}, part="status")
    for item in items:
        youtube.wait_until_scheduled(item["id"], item["publish_at"])

    record = [{"youtube_id": item["id"], "publish_at": item["publish_at"]} for item in items]
    if only:
        published["shorts"] += record
    else:
        published = {"long": record[0], "shorts": record[1:]}
    (episode / "published.json").write_text(json.dumps(published, indent=2) + "\n", encoding="utf-8")
    return published


def _captions(youtube, video_id, path):
    boundary = "load-path-captions"
    about = json.dumps({"snippet": {"videoId": video_id, "language": "en", "name": "English"}})
    body = (f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{about}\r\n"
            f"--{boundary}\r\nContent-Type: application/octet-stream\r\n\r\n").encode() + path.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
    youtube.call("POST", "captions", body, base=UPLOAD, content_type=f"multipart/related; boundary={boundary}",
                 part="snippet", uploadType="multipart")

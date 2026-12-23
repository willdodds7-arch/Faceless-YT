"""Publishing against a local stand-in for YouTube that speaks real HTTP."""
import hashlib
import json
import re
import shutil
import threading
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import pytest

from channel import publish as publishing
from channel import youtube as client
from channel.__main__ import main
from channel.checks import check_episode
from test_checks import SAMPLE, add_qc, add_review, status

ENV = {name: "test-value" for name in client.SECRETS}
FIRST = datetime.now(timezone.utc).replace(microsecond=0) + timedelta(days=3)


class FakeYouTube:
    def __init__(self):
        self.videos, self.captions, self.thumbnails, self.files = {}, {}, {}, {}
        self.drop_after = None  # Bytes to accept before failing the first upload attempt.
        self.fail = {}  # Path ending to HTTP status, used once.
        self.pending = {}
        self.scope, self.long_uploads = " ".join(client.SCOPES.values()), "allowed"

    def handle(self, method, url, headers, body):
        path, query = urlparse(url).path, {k: v[0] for k, v in parse_qs(urlparse(url).query).items()}
        for ending, code in list(self.fail.items()):
            if path.endswith(ending):
                del self.fail[ending]
                return code, {}, {"error": {"message": "told to fail", "errors": [{"reason": "test"}]}}
        if path == "/token":
            return 200, {}, {"access_token": "t", "expires_in": 3600, "scope": self.scope}
        if path.startswith("/session/"):
            return self.receive(path.rsplit("/", 1)[1], headers, body)
        if path == "/upload/videos":
            key = str(len(self.pending))
            self.pending[key] = {"body": json.loads(body), "size": int(headers["X-Upload-Content-Length"]), "data": b""}
            return 200, {"Location": f"{self.base}/session/{key}"}, None
        if path == "/upload/thumbnails/set":
            self.thumbnails[query["videoId"]] = body
            return 200, {}, {}
        if path == "/upload/captions":
            about = json.loads(re.search(rb"\r\n\r\n(\{.*?\})\r\n--", body, re.S)[1])
            self.captions.setdefault(about["snippet"]["videoId"], []).append(body)
            return 200, {}, {}
        if path == "/api/captions":
            return 200, {}, {"items": [{"snippet": {"trackKind": "standard"}} for _ in self.captions.get(query["videoId"], [])]}
        if path == "/api/channels":
            return 200, {}, {"items": [{"snippet": {"title": "Test channel"}, "contentDetails": {"relatedPlaylists": {"uploads": "UU"}},
                                         "status": {"longUploadsStatus": self.long_uploads}}]}
        if path == "/stats/reports":
            return 200, {}, {"rows": []}
        if path == "/api/playlistItems":
            return 200, {}, {"items": [{"contentDetails": {"videoId": i}} for i in self.videos]}
        if path == "/api/videos" and method == "GET":
            return 200, {}, {"items": [self.videos[i] for i in query["id"].split(",")]}
        if path == "/api/videos" and method == "PUT":
            change = json.loads(body)
            self.videos[change["id"]]["status"] = change["status"]
            return 200, {}, {}
        return 404, {}, {}

    def receive(self, key, headers, body):
        held = self.pending[key]
        asked = headers.get("Content-Range", "")
        if not asked.startswith("bytes */"):
            start = int(re.match(r"bytes (\d+)-", asked)[1]) if asked else 0
            assert start == len(held["data"]), "bytes were skipped or repeated"
            if self.drop_after is not None:
                held["data"], self.drop_after = body[: self.drop_after], None
                return 503, {}, {}
            held["data"] += body
        if len(held["data"]) < held["size"]:
            return 308, {"Range": f"bytes=0-{len(held['data']) - 1}"} if held["data"] else {}, None
        name = f"v{len(self.videos)}"
        self.files[name] = held["data"]
        self.videos[name] = {"id": name, **held["body"], "processingDetails": {"processingStatus": "succeeded"}}
        return 201, {}, {"id": name}


@pytest.fixture
def fake(monkeypatch):
    site = FakeYouTube()

    class Handler(BaseHTTPRequestHandler):
        def answer(self):
            body = self.rfile.read(int(self.headers.get("Content-Length") or 0))
            code, headers, data = site.handle(self.command, self.path, self.headers, body)
            data = json.dumps(data).encode() if data is not None else b""
            self.send_response(code)
            for key, value in headers.items():
                self.send_header(key, value)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        do_GET = do_POST = do_PUT = answer

        def log_message(self, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    site.base = f"http://127.0.0.1:{server.server_port}"
    monkeypatch.setattr(client, "API", site.base + "/api/")
    monkeypatch.setattr(client, "UPLOAD", site.base + "/upload/")
    monkeypatch.setattr(publishing, "UPLOAD", site.base + "/upload/")
    monkeypatch.setattr(client, "STATS", site.base + "/stats/")
    monkeypatch.setattr(client, "TOKEN", site.base + "/token")
    yield site
    server.shutdown()


@pytest.fixture
def youtube(fake):
    return client.YouTube(ENV, sleep=lambda seconds: None)


@pytest.fixture
def ready(tmp_path):
    """An episode that has passed both reviews, and its finished files."""
    episode, build = tmp_path / SAMPLE.name, tmp_path / "build"
    shutil.copytree(SAMPLE, episode)
    build.mkdir()
    names = ["long"] + [s["id"] for s in json.loads((episode / "script.json").read_text())["shorts"]]
    for name in names:
        (build / f"{name}.mp4").write_bytes(name.encode() * 5000)
        (build / f"{name}.srt").write_text("1\n00:00:00,000 --> 00:00:01,000\nHello\n")
    (build / "thumbnail.jpg").write_bytes(b"picture")
    add_qc(episode)
    qc = json.loads((episode / "qc.json").read_text())
    for name, facts in zip(names, [qc["long"], *(dict(s) for s in qc["shorts"])]):
        facts["sha256"] = hashlib.sha256((build / f"{name}.mp4").read_bytes()).hexdigest()
        if name != "long":
            qc["shorts"][names.index(name) - 1] = facts
    (episode / "qc.json").write_text(json.dumps(qc))
    add_review(episode, "script")
    add_review(episode, "video")
    for _ in range(3):
        assert main(["advance", str(episode)]) == 0
    assert status(episode) == "video_passed"
    return episode, build


def test_everything_is_uploaded_then_scheduled(ready, fake, youtube):
    published = publishing.publish(*ready, FIRST, youtube)
    assert len(fake.videos) == 4 and len(fake.captions) == 4
    assert fake.thumbnails == {published["long"]["youtube_id"]: b"picture"}
    times = [published["long"], *published["shorts"]]
    assert [datetime.fromisoformat(t["publish_at"]) - FIRST for t in times] == [timedelta(days=d) for d in range(4)]
    for video in fake.videos.values():
        assert video["status"]["privacyStatus"] == "private" and video["status"]["publishAt"]
        assert video["status"]["selfDeclaredMadeForKids"] is False
    assert check_episode(ready[0], "scheduled") == []


@pytest.mark.parametrize("step", ["/upload/thumbnails/set", "/upload/captions"])
def test_a_failure_schedules_nothing_and_a_second_run_sends_nothing_twice(ready, fake, youtube, step):
    fake.fail[step] = 403
    with pytest.raises(client.YouTubeError, match="told to fail"):
        publishing.publish(*ready, FIRST, youtube)
    assert not any("publishAt" in v["status"] for v in fake.videos.values())
    publishing.publish(*ready, FIRST, youtube)
    assert len(fake.videos) == 4 and all(len(c) == 1 for c in fake.captions.values())


@pytest.mark.parametrize("held", [0, 7000])
def test_a_dropped_upload_continues_where_it_stopped(ready, fake, youtube, held):
    fake.drop_after = held
    published = publishing.publish(*ready, FIRST, youtube)
    assert fake.files[published["long"]["youtube_id"]] == (ready[1] / "long.mp4").read_bytes()


@pytest.mark.parametrize("lag, confirmed", [(2, True), (99, False)])
def test_a_schedule_that_shows_late_is_waited_for(ready, fake, youtube, monkeypatch, lag, confirmed):
    real, seen = youtube.call, []

    def late(method, resource, *args, **query):
        answer = real(method, resource, *args, **query)
        if (method, resource, query.get("part")) == ("GET", "videos", "status"):
            seen.append(1)
            if len(seen) <= lag:
                for item in answer["items"]:
                    item["status"].pop("publishAt", None)
        return answer

    monkeypatch.setattr(youtube, "call", late)
    if confirmed:
        publishing.publish(*ready, FIRST, youtube)
        assert (ready[0] / "published.json").exists()
    else:
        with pytest.raises(client.YouTubeError, match="did not confirm"):
            publishing.publish(*ready, FIRST, youtube)


def test_a_public_video_is_never_changed(ready, fake, youtube):
    published = publishing.publish(*ready, FIRST, youtube)
    fake.videos[published["long"]["youtube_id"]]["status"] = {"privacyStatus": "public"}
    before = json.dumps(fake.videos)
    with pytest.raises(client.YouTubeError, match="already public"):
        publishing.publish(*ready, FIRST, youtube)
    assert json.dumps(fake.videos) == before


def test_a_late_short_is_added_without_touching_the_rest(ready, fake, youtube):
    episode, build = ready
    first = publishing.publish(episode, build, FIRST, youtube)
    assert main(["advance", str(episode)]) == 0 and status(episode) == "scheduled"
    for video in fake.videos.values():
        video["status"] = {"privacyStatus": "public"}
    before = json.dumps(fake.videos)
    with pytest.raises(client.YouTubeError, match="not the one Short"):
        publishing.publish(episode, build, FIRST, youtube, only="s3")
    assert json.dumps(fake.videos) == before

    script, qc = json.loads((episode / "script.json").read_text()), json.loads((episode / "qc.json").read_text())
    script["shorts"].append(script["shorts"][0] | {"id": "s4", "title": "The story"})
    (build / "s4.mp4").write_bytes(b"story" * 5000)
    (build / "s4.srt").write_text((build / "s1.srt").read_text())
    qc["shorts"].append(qc["shorts"][0] | {"sha256": hashlib.sha256((build / "s4.mp4").read_bytes()).hexdigest()})
    (episode / "script.json").write_text(json.dumps(script))
    (episode / "qc.json").write_text(json.dumps(qc))
    add_review(episode, "script")
    add_review(episode, "video")
    later = FIRST + timedelta(days=4)
    published = publishing.publish(episode, build, later, youtube, only="s4")
    assert published["shorts"][:3] == first["shorts"] and published["long"] == first["long"]
    added = fake.videos.pop(published["shorts"][3]["youtube_id"])
    assert datetime.fromisoformat(added["status"]["publishAt"]) == later
    assert json.dumps(fake.videos) == before
    assert check_episode(episode, "scheduled") == []


def test_a_short_with_a_story_says_the_story_is_made_up(ready):
    episode, build = ready
    script = json.loads((episode / "script.json").read_text())
    used = script["shorts"][0]["line_ids"][0]
    next(line for line in script["lines"] if line["id"] == used).update(kind="story")
    (episode / "script.json").write_text(json.dumps(script))
    items = publishing.plan(episode, build, FIRST)
    assert publishing.STORY_NOTICE in items[1]["description"]


def remake(episode, build):
    """Give every video of a passed episode new content, reviewed again."""
    qc = json.loads((episode / "qc.json").read_text())
    names = ["long"] + [s["id"] for s in json.loads((episode / "script.json").read_text())["shorts"]]
    for name, facts in zip(names, [qc["long"], *qc["shorts"]], strict=True):
        (build / f"{name}.mp4").write_bytes(b"new " + name.encode() * 5000)
        facts["sha256"] = hashlib.sha256((build / f"{name}.mp4").read_bytes()).hexdigest()
    (episode / "qc.json").write_text(json.dumps(qc))
    add_review(episode, "video")


def test_a_remake_never_reuses_the_old_upload(ready, fake, youtube):
    publishing.publish(*ready, FIRST, youtube)
    remake(*ready)
    before = json.dumps(fake.videos)
    with pytest.raises(client.YouTubeError, match="another version"):
        publishing.publish(*ready, FIRST, youtube)
    assert json.dumps(fake.videos) == before


@pytest.mark.parametrize("bare", [True, False])
def test_a_remake_replaces_the_scheduled_version(ready, fake, youtube, bare):
    publishing.publish(*ready, FIRST, youtube)
    old = set(fake.videos)
    if bare:  # Uploads made before markers named the file.
        for video in fake.videos.values():
            video["snippet"]["tags"] = [re.sub(r"^(loadpath-\d+-\w+)-\w+$", r"\1", t) for t in video["snippet"]["tags"]]
    remake(*ready)
    published = publishing.publish(*ready, FIRST, youtube, replace=True)
    new = {v["youtube_id"] for v in [published["long"], *published["shorts"]]}
    assert len(old) == len(new) == 4 and not old & new
    assert all("publishAt" not in fake.videos[i]["status"] and fake.videos[i]["status"]["privacyStatus"] == "private" for i in old)
    assert all(fake.videos[i]["status"]["publishAt"] for i in new)
    publishing.publish(*ready, FIRST, youtube, replace=True)
    assert len(fake.videos) == 8


def test_a_short_the_remake_dropped_is_held_back_too(ready, fake, youtube):
    publishing.publish(*ready, FIRST, youtube)
    fake.videos["v3"]["snippet"]["tags"] = ["loadpath-" + ready[0].name[:3] + "-s9"]
    remake(*ready)
    publishing.publish(*ready, FIRST, youtube, replace=True)
    assert "publishAt" not in fake.videos["v3"]["status"]


def test_a_failed_remake_leaves_the_old_schedule(ready, fake, youtube):
    publishing.publish(*ready, FIRST, youtube)
    times = {i: v["status"]["publishAt"] for i, v in fake.videos.items()}
    remake(*ready)
    fake.fail["/upload/thumbnails/set"] = 403
    with pytest.raises(client.YouTubeError, match="told to fail"):
        publishing.publish(*ready, FIRST, youtube, replace=True)
    assert all(fake.videos[i]["status"]["publishAt"] == at for i, at in times.items())


def test_holding_an_episode_spares_public_videos(ready, fake, youtube):
    publishing.publish(*ready, FIRST, youtube)
    mine = publishing.uploads_of(ready[0], youtube)
    assert len(mine) == 4 and publishing.uploads_of("999-another", youtube) == []
    fake.videos["v0"]["status"] = {"privacyStatus": "public"}
    before = json.dumps(fake.videos)
    with pytest.raises(client.YouTubeError, match="already public"):
        publishing.hold(youtube, publishing.uploads_of(ready[0], youtube))
    assert json.dumps(fake.videos) == before
    publishing.hold(youtube, [v for v in publishing.uploads_of(ready[0], youtube) if v["id"] != "v0"])
    assert not any("publishAt" in v["status"] for v in fake.videos.values())


def test_a_file_that_was_not_reviewed_is_refused(ready, fake, youtube):
    (ready[1] / "s2.mp4").write_bytes(b"something else")
    with pytest.raises(client.YouTubeError, match="s2.mp4 is not the file"):
        publishing.publish(*ready, FIRST, youtube)
    assert not fake.videos


@pytest.mark.parametrize("first, message", [
    (datetime(2099, 1, 1), "time zone"),
    (datetime.now(timezone.utc) + timedelta(minutes=30), "two hours"),
])
def test_bad_publish_times_are_refused(ready, youtube, first, message):
    with pytest.raises(client.YouTubeError, match=message):
        publishing.publish(*ready, first, youtube)


def test_an_unreviewed_episode_is_refused(ready, fake, youtube):
    state = json.loads((ready[0] / "state.json").read_text())
    state["history"].pop()
    state["status"] = "rendered"
    (ready[0] / "state.json").write_text(json.dumps(state))
    with pytest.raises(client.YouTubeError, match="video_passed"):
        publishing.publish(*ready, FIRST, youtube)
    assert not fake.videos


def test_missing_secrets_are_named():
    with pytest.raises(client.YouTubeError, match="YOUTUBE_REFRESH_TOKEN"):
        client.YouTube({"YOUTUBE_CLIENT_ID": "a", "YOUTUBE_CLIENT_SECRET": "b"})


def test_expired_access_is_explained_without_the_secret(fake):
    fake.fail["/token"] = 400
    with pytest.raises(client.YouTubeError, match="may need renewing") as caught:
        client.YouTube(ENV).channel()
    assert "test-value" not in str(caught.value)


def test_working_access_has_no_problems(youtube):
    assert youtube.account() == ("Test channel", [])


def test_missing_permissions_are_listed(fake, youtube):
    fake.scope, fake.long_uploads = client.SCOPES["uploads"], "eligible"
    fake.fail["/stats/reports"] = 403
    _, problems = youtube.account()
    assert len(problems) == 3 and "stats" in problems[0] and "phone" in problems[1] and "told to fail" in problems[2]

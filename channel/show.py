"""Work out what is on screen when, for the long video and each Short."""
import json
from pathlib import Path

LEAD = 0.25  # A scene cuts in just before its first word.
TAIL = 1.2
NEVER = 1e9


def _read(episode, name):
    return json.loads((Path(episode) / f"{name}.json").read_text(encoding="utf-8"))


def _shift(line, offset):
    return {"start": round(line["start"] + offset, 3), "end": round(line["end"] + offset, 3),
            "words": [{"word": w["word"], "start": round(w["start"] + offset, 3), "end": round(w["end"] + offset, 3)}
                      for w in line["words"]]}


def _frozen(line, at):
    return {"start": at, "end": at, "words": [{"word": w["word"], "start": at, "end": at} for w in line["words"]]}


CLIP_FPS = 12


def _shots(value):
    """Every part of a scene that shows an asset."""
    if isinstance(value, dict):
        if "asset" in value:
            yield value
        value = list(value.values())
    for item in value if isinstance(value, list) else []:
        yield from _shots(item)


def _media(assets, scenes, asset_dir):
    """The images and clips the scenes use. Each clip in a scene gets the key of its folder of frames."""
    used = {a for s in scenes for a in s["asset_ids"]}
    known = {a["id"]: a for a in assets if a["id"] in used}
    images = {i: {"path": str((Path(asset_dir) / i).resolve()), "credit": a["credit"], "kind": "image"}
              for i, a in known.items() if a["kind"] == "image"}
    clips = {}
    for shot in _shots([s["data"] for s in scenes]):
        asset = known[shot["asset"]]
        if asset["kind"] == "video":
            start, length = shot.get("from", 0), shot.get("dur", 6)
            shot["key"] = f"{asset['id']}-{start:g}-{length:g}"
            clips[shot["key"]] = {"path": str((Path(asset_dir) / asset["id"]).resolve()), "from": start, "dur": length,
                                  "fps": CLIP_FPS, "credit": asset["credit"], "kind": "video"}
    return {"images": images, "clips": clips}


def build_long(episode, timings, asset_dir):
    storyboard, assets = _read(episode, "storyboard")["scenes"], _read(episode, "assets")["assets"]
    cues = {line["id"]: _shift(line, 0) for line in timings["lines"]}
    duration = round(timings["duration"] + TAIL, 3)
    scenes = []
    for index, scene in enumerate(storyboard):
        start = 0 if index == 0 else cues[scene["line_ids"][0]]["start"] - LEAD
        scenes.append({**scene, "start": round(start, 3)})
    for scene, following in zip(scenes, scenes[1:] + [{"start": duration}]):
        scene["end"] = following["start"]
    return {"format": "wide", "title": _read(episode, "metadata")["title"], "duration": duration, "cues": cues,
            "scenes": scenes, **_media(assets, scenes, asset_dir)}


def build_short(episode, timings, asset_dir, short):
    """Re-cut the chosen lines and return (show, [(from, to)] audio segments)."""
    storyboard, assets = _read(episode, "storyboard")["scenes"], _read(episode, "assets")["assets"]
    lines = {line["id"]: line for line in timings["lines"]}
    order = [line["id"] for line in timings["lines"]]
    clock, segments, placed = 0.15, [], {}
    for line_id in short["line_ids"]:
        line = lines[line_id]
        begin, finish = line["start"] - 0.05, line["end"] + 0.3
        placed[line_id] = _shift(line, clock - line["start"])
        segments.append((round(begin, 3), round(finish, 3)))
        clock += finish - begin
    duration = round(clock + 0.6, 3)

    scenes = []
    for line_id in short["line_ids"]:
        source = next(s for s in storyboard if line_id in s["line_ids"])
        if scenes and scenes[-1]["id"] == source["id"]:
            scenes[-1]["shown"].append(line_id)
            continue
        start = 0 if not scenes else placed[line_id]["start"] - LEAD / 2
        scenes.append({**source, "start": round(start, 3), "shown": [line_id]})
    for scene, following in zip(scenes, scenes[1:] + [{"start": duration}]):
        scene["end"] = following["start"]
        first = order.index(scene.pop("shown")[0])
        # Lines this Short leaves out: earlier ones have already happened, later ones never do.
        for line_id in scene["line_ids"]:
            if line_id not in placed:
                placed[line_id] = _frozen(lines[line_id], 0 if order.index(line_id) < first else NEVER)
    show = {"format": "tall", "title": short["title"], "duration": duration, "cues": placed, "scenes": scenes,
            **_media(assets, scenes, asset_dir)}
    return show, segments


def captions(cues, limit=42):
    """Return SubRip captions of up to two lines each."""
    blocks = []
    for cue in cues:
        group = []
        for word in cue["words"]:
            text = " ".join(w["word"] for w in group + [word])
            if group and (len(text) > limit * 2 or (len(text) > limit and group[-1]["word"][-1] in ".?!")):
                blocks.append(group)
                group = []
            group.append(word)
        blocks.append(group)

    def stamp(seconds):
        ms = round(seconds * 1000)
        return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"

    out = []
    for number, group in enumerate(blocks, 1):
        words, text = [w["word"] for w in group], " ".join(w["word"] for w in group)
        if len(text) > limit:
            split = min(range(1, len(words)), key=lambda i: abs(len(" ".join(words[:i])) - len(text) / 2))
            text = " ".join(words[:split]) + "\n" + " ".join(words[split:])
        end = group[-1]["end"] + 0.15
        if number < len(blocks):
            end = min(end, blocks[number][0]["start"])  # Two captions must never show at once.
        out.append(f"{number}\n{stamp(group[0]['start'])} --> {stamp(end)}\n{text}\n")
    return "\n".join(out)

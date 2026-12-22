"""Validate an episode folder: file formats, cross-references and state."""
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

SCHEMAS = Path(__file__).resolve().parent.parent / "schemas"

DRAFT_FILES = ["topic", "claims", "script", "storyboard", "assets", "metadata"]

STORY_NOTICE = "Tommy, his mates and his stories are made up."

ORDER = ["drafted", "script_passed", "rendered", "video_passed", "scheduled", "live"]

# Files that must exist by the time an episode reaches each status.
ADDED_FILES = {
    "drafted": DRAFT_FILES,
    "script_passed": ["review-script"],
    "rendered": ["qc"],
    "video_passed": ["review-video"],
    "scheduled": ["published"],
    "live": [],
}


def required_files(status):
    reached = ORDER[: ORDER.index(status) + 1]
    return [name for step in reached for name in ADDED_FILES[step]]


def content_hash(folder, stage):
    """Fingerprint of what a review covers, so later edits void the review."""
    names = DRAFT_FILES + (["qc"] if stage == "video" else [])
    digest = hashlib.sha256()
    for name in names:
        data = json.loads((Path(folder) / f"{name}.json").read_text(encoding="utf-8"))
        digest.update(json.dumps([name, data], sort_keys=True).encode())
    return digest.hexdigest()


def _load(folder, name, errors):
    path = folder / f"{name}.json"
    if not path.is_file():
        errors.append(f"{path.name}: file is missing")
        return None
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, UnicodeDecodeError) as exc:
        errors.append(f"{path.name}: not valid JSON ({exc})")
        return None
    schema = json.loads((SCHEMAS / f"{name}.schema.json").read_text(encoding="utf-8"))
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    problems = sorted(validator.iter_errors(data), key=lambda e: e.json_path)
    for problem in problems:
        errors.append(f"{path.name}: {problem.json_path}: {problem.message}")
    return None if problems else data


def _ids(items, label, errors):
    counts = Counter(item["id"] for item in items)
    errors.extend(f"{label}: id {i} is used {n} times" for i, n in counts.items() if n > 1)
    return set(counts)


def _known(refs, known, label, errors):
    errors.extend(f"{label}: refers to unknown id {r}" for r in refs if r not in known)


def _cues(value):
    """Every moment a scene's data refers to, such as "l12" or "l12:word"."""
    if isinstance(value, dict):
        for key, item in value.items():
            if (key in ("at", "until") or key.endswith("_at")) and isinstance(item, str):
                yield item
            else:
                yield from _cues(item)
    elif isinstance(value, list):
        for item in value:
            yield from _cues(item)


def _shown_assets(value):
    """Every asset a scene's data puts on screen."""
    if isinstance(value, dict):
        if isinstance(value.get("asset"), str):
            yield value["asset"]
        value = list(value.values())
    for item in value if isinstance(value, list) else []:
        yield from _shown_assets(item)


def _bare(word):
    return re.sub(r"[^a-z0-9]", "", word.lower())


def _check_cues(docs, errors):
    lines = {line["id"]: {_bare(w) for w in line["text"].split()} for line in docs["script"]["lines"]}
    for scene in docs["storyboard"]["scenes"]:
        for cue in _cues(scene["data"]):
            line, _, word = cue.partition(":")
            if line not in scene["line_ids"]:
                errors.append(f"storyboard.json: {scene['id']}: cue {cue} is not one of this scene's lines")
            elif word and _bare(word) not in lines[line]:
                errors.append(f"storyboard.json: {scene['id']}: cue {cue}: that word is not in the line")


def _cross_check(docs, errors):
    sources = _ids(docs["topic"]["sources"], "topic.json", errors)
    claims = _ids(docs["claims"]["claims"], "claims.json", errors)
    lines = _ids(docs["script"]["lines"], "script.json", errors)
    _ids(docs["script"]["shorts"], "script.json", errors)
    _ids(docs["storyboard"]["scenes"], "storyboard.json", errors)
    assets = _ids(docs["assets"]["assets"], "assets.json", errors)

    for claim in docs["claims"]["claims"]:
        _known([claim["source_id"]], sources, f"claims.json: {claim['id']}", errors)
    for line in docs["script"]["lines"]:
        label = f"script.json: {line['id']}"
        _known(line["claim_ids"], claims, label, errors)
        if line["kind"] in ("fact", "analysis") and not line["claim_ids"]:
            errors.append(f"{label}: {line['kind']} lines must cite at least one claim")
        if line["kind"] == "story" and line["claim_ids"]:
            errors.append(f"{label}: story lines are made up, so they cannot cite a claim")
    for short in docs["script"]["shorts"]:
        _known(short["line_ids"], lines, f"script.json: {short['id']}", errors)

    shown = set()
    for scene in docs["storyboard"]["scenes"]:
        label = f"storyboard.json: {scene['id']}"
        _known(scene["line_ids"], lines, label, errors)
        _known(scene["asset_ids"], assets, label, errors)
        for asset in sorted(set(_shown_assets(scene["data"])) - set(scene["asset_ids"])):
            errors.append(f"{label}: shows {asset}, which is not in its asset_ids")
        if scene["type"] == "archive_image" and not scene["asset_ids"]:
            errors.append(f"{label}: an archive_image scene must name an asset")
        shown.update(scene["line_ids"])
    errors.extend(f"storyboard.json: script line {i} has no scene" for i in sorted(lines - shown))
    spoken = [line["id"] for line in docs["script"]["lines"]]
    drawn = [i for scene in docs["storyboard"]["scenes"] for i in scene["line_ids"]]
    if lines == shown and drawn != spoken:
        errors.append("storyboard.json: scenes must cover the script lines once each, in order")
    if lines == shown:
        _check_cues(docs, errors)

    metadata = docs["metadata"]
    if metadata["narration_notice"] not in metadata["description"]:
        errors.append("metadata.json: description must include the narration_notice text")
    if any(line["kind"] == "story" for line in docs["script"]["lines"]) and STORY_NOTICE not in metadata["description"]:
        errors.append(f"metadata.json: description must say: {STORY_NOTICE}")
    cutaways = [s["id"] for s in docs["storyboard"]["scenes"] if s["type"] == "cutaway"]
    if metadata["thumbnail_scene"] not in cutaways:
        errors.append("metadata.json: thumbnail_scene must name a cutaway scene")
    if picture := metadata.get("thumbnail_photo"):
        if picture["asset"] not in {a["id"] for a in docs["assets"]["assets"] if a["kind"] == "image"}:
            errors.append("metadata.json: thumbnail_photo must name an image in assets.json")


def _check_review(folder, docs, name, errors):
    review = docs[name]
    for gate, verdict in review["gates"].items():
        if not verdict["pass"]:
            errors.append(f"{name}.json: gate {gate} failed: {verdict['reason']}")
    if review["content_hash"] != content_hash(folder, review["stage"]):
        errors.append(f"{name}.json: the episode changed after this review, so review it again")


def check_episode(folder, status=None):
    """Return a list of problems. Empty means the episode is valid.

    `status` checks the folder as if it had reached that status, which is how
    an episode is tested before it advances.
    """
    folder = Path(folder)
    errors = []
    state = _load(folder, "state", errors)
    if state is None:
        return errors
    if state["episode"] != folder.name:
        errors.append(f"state.json: episode is {state['episode']!r} but the folder is {folder.name!r}")

    path = [entry["status"] for entry in state["history"]]
    if path[-1] != state["status"]:
        errors.append(f"state.json: status is {state['status']} but the history ends at {path[-1]}")
    steps = path[:-1] if path[-1] == "skipped" else path
    if steps != ORDER[: len(steps)] or not steps:
        errors.append(f"state.json: history skips or repeats a step: {' > '.join(path)}")

    status = status or state["status"]
    if status == "skipped":
        return errors

    names = required_files(status)
    docs = {name: _load(folder, name, errors) for name in names}
    if any(docs[name] is None for name in names):
        return errors  # Cross-checks need every file to be well formed.

    _cross_check(docs, errors)
    for name in ("review-script", "review-video"):
        if name in docs:
            _check_review(folder, docs, name, errors)
    return errors

"""Build every output for an episode: long video, Shorts, captions, thumbnails and qc.json."""
import hashlib
import json
import re
import shutil
import subprocess
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf

from . import qc
from .narrate import RATE, narrate
from .show import build_long, build_short, captions

ROOT = Path(__file__).resolve().parent.parent
RENDER = ROOT / "scenes" / "render.mjs"
LOUDNESS = -14


def run(*command):
    result = subprocess.run([str(c) for c in command], capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(f"{command[0]} failed:\n{result.stderr[-3000:]}")
    return result.stderr + result.stdout


def fetch_assets(episode, folder):
    """Download each listed asset once."""
    folder.mkdir(parents=True, exist_ok=True)
    for asset in json.loads((episode / "assets.json").read_text(encoding="utf-8"))["assets"]:
        path = folder / asset["id"]
        if path.is_file():
            continue
        request = urllib.request.Request(asset["url"], headers={"User-Agent": "Mozilla/5.0 (compatible; asset-fetch/1.0)"})
        with urllib.request.urlopen(request, timeout=60) as response:
            kind = response.headers.get_content_type()
            if not kind.startswith(asset["kind"]):
                raise RuntimeError(f"{asset['id']}: expected {asset['kind']}, got {kind} from {asset['url']}")
            path.write_bytes(response.read())


def bed(seconds, seed):
    """A quiet, slowly moving chord to sit under the voice. Generated, so there are no rights to clear."""
    rng = np.random.default_rng(seed)
    t = np.arange(int(seconds * RATE), dtype=np.float32) / RATE
    chords = [(55.0, 82.41, 130.81), (43.65, 87.31, 130.81), (49.0, 73.42, 123.47), (55.0, 82.41, 123.47)]
    out, span = np.zeros_like(t), 16.0
    for index in range(int(seconds / span) + 2):
        centre = index * span
        window = np.clip(1 - np.abs(t - centre) / span, 0, 1)
        window = window * window * (3 - 2 * window)
        for note in chords[index % len(chords)]:
            for detune in (0.997, 1.003):
                phase = rng.uniform(0, 2 * np.pi)
                out += window * np.sin(2 * np.pi * note * detune * t + phase) * (55 / note) ** 0.5
    fade = np.clip(np.minimum(t / 2, (seconds - t) / 2.5), 0, 1)
    return out * fade / np.abs(out).max()


def mix(voice, path, seed):
    """Lay the bed under the voice, then bring the mix to broadcast loudness."""
    raw = path.with_suffix(".raw.wav")
    level = np.sqrt(np.mean(voice[np.abs(voice) > 0.01] ** 2))
    music = bed(len(voice) / RATE, seed)[: len(voice)]
    sf.write(raw, voice + music * level * 0.16, RATE, subtype="FLOAT")
    target = f"loudnorm=I={LOUDNESS}:TP=-1.5:LRA=11"
    report = run("ffmpeg", "-i", raw, "-af", f"{target}:print_format=json", "-f", "null", "-")
    first = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", report)[0])
    measured = ":".join(f"measured_{k}={first['input_' + v]}" for k, v in
                        [("I", "i"), ("TP", "tp"), ("LRA", "lra"), ("thresh", "thresh")])
    run("ffmpeg", "-y", "-i", raw, "-af", f"{target}:{measured}:offset={first['target_offset']}", "-ar", 48000, "-ac", 2, path)
    raw.unlink()


def cut(voice, segments, tail):
    """Join segments of the narration, with short fades so the joins do not click."""
    fade = int(0.01 * RATE)
    pieces = [np.zeros(int(0.15 * RATE), np.float32)]
    for start, end in segments:
        piece = voice[int(start * RATE): int(end * RATE)].copy()
        piece[:fade] *= np.linspace(0, 1, fade)
        piece[-fade:] *= np.linspace(1, 0, fade)
        pieces.append(piece)
    return np.concatenate(pieces + [np.zeros(int(tail * RATE), np.float32)])


def fit(voice, seconds):
    size = int(seconds * RATE)
    return np.pad(voice, (0, max(0, size - len(voice))))[:size]


def plan(episode, build):
    """Narrate, then work out the timed show for each video."""
    episode, build = Path(episode), Path(build)
    timings_path, key_path = build / "timings.json", build / "narration.key"
    sources = [episode / "script.json", ROOT / "pronunciations.json", ROOT / "channel" / "narrate.py"]
    key = hashlib.sha256(b"".join(p.read_bytes() for p in sources)).hexdigest()
    if key_path.is_file() and key_path.read_text() == key and (build / "narration.wav").is_file():
        timings = json.loads(timings_path.read_text(encoding="utf-8"))
    else:
        timings = narrate(episode, build)
        key_path.write_text(key)
    voice, _ = sf.read(build / "narration.wav", dtype="float32")
    fetch_assets(episode, build / "assets")

    long = build_long(episode, timings, build / "assets")
    videos = [("long", long, fit(voice, long["duration"]))]
    for short in json.loads((episode / "script.json").read_text(encoding="utf-8"))["shorts"]:
        show, segments = build_short(episode, timings, build / "assets", short)
        videos.append((short["id"], show, fit(cut(voice, segments, 0.6), show["duration"])))
    for name, show, _ in videos:
        (build / f"{name}.show.json").write_text(json.dumps(show), encoding="utf-8")
        cues = [show["cues"][line] for scene in show["scenes"] for line in scene["line_ids"] if show["cues"][line]["end"] > show["cues"][line]["start"]]
        (build / f"{name}.srt").write_text(captions(cues), encoding="utf-8")
    return timings, videos


def audit(build, names):
    """Draw every scene and stop if any text is cut off or overlapping."""
    problems = []
    for name in names:
        result = subprocess.run(["node", str(RENDER), str(build / f"{name}.show.json"), "audit", str(build / f"{name}-stills")],
                                capture_output=True, text=True)
        if result.returncode:
            problems.append(f"{name}: {result.stderr.strip()}")
    if problems:
        raise RuntimeError("scene audit failed\n" + "\n".join(problems))


def produce(episode, build, check_only=False):
    episode, build = Path(episode), Path(build)
    _, videos = plan(episode, build)
    audit(build, [name for name, _, _ in videos])
    if check_only:
        return
    for seed, (name, _, voice) in enumerate(videos):
        audio, silent, out = build / f"{name}.wav", build / f"{name}.silent.mp4", build / f"{name}.mp4"
        mix(voice, audio, seed)
        run("node", RENDER, build / f"{name}.show.json", "video", silent)
        run("ffmpeg", "-y", "-i", silent, "-i", audio, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out)
        silent.unlink()
    run("node", ROOT / "scenes" / "thumbnail.mjs", episode, build)
    measured = {"long": qc.measure(build / "long.mp4", videos[0][1]),
                "shorts": [qc.measure(build / f"{name}.mp4", show) for name, show, _ in videos[1:]]}
    (build / "qc.json").write_text(json.dumps(measured, indent=2) + "\n", encoding="utf-8")
    shutil.copy(build / "qc.json", episode / "qc.json")
    return measured

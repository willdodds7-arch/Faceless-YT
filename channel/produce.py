"""Build every output for an episode: long video, Shorts, captions, thumbnails and qc.json."""
import hashlib
import http.client
import json
import re
import shutil
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf

from . import qc, sound
from .narrate import RATE, VOICE, narrate
from .show import build_long, build_short, captions

ROOT = Path(__file__).resolve().parent.parent
RENDER = ROOT / "scenes" / "render.mjs"
LOUDNESS = -14


def run(*command):
    result = subprocess.run([str(c) for c in command], capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(f"{command[0]} failed:\n{result.stderr[-3000:]}")
    return result.stderr + result.stdout


def _from_pdf(document, xref):
    """One picture out of a PDF, by its object number."""
    import pymupdf

    with pymupdf.open(stream=document, filetype="pdf") as pdf:
        return pdf.extract_image(xref)["image"]


def _download(url, tries=4, sleep=time.sleep):
    """The content type and bytes at a URL. Tries again if the connection drops or the server is busy."""
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; asset-fetch/1.0)"})
    for left in reversed(range(tries)):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                content = response.read()
                # The Library of Congress sometimes sends a picture without saying what it is. Then go by its first bytes.
                if response.headers["Content-Type"] is None and content.startswith(b"\xff\xd8\xff"):
                    return "image/jpeg", content
                return response.headers.get_content_type(), content
        except (OSError, http.client.HTTPException) as error:
            refused = isinstance(error, urllib.error.HTTPError) and error.code != 429 and error.code < 500
            if refused or not left:
                raise
            sleep(5 * 2 ** (tries - 1 - left))


def fetch_assets(episode, folder):
    """Download each listed asset once. A `pdf_image` is a picture inside the PDF at `url`."""
    folder.mkdir(parents=True, exist_ok=True)
    for asset in json.loads((episode / "assets.json").read_text(encoding="utf-8"))["assets"]:
        path = folder / asset["id"]
        if path.is_file():
            continue
        kind, content = _download(asset["url"])
        wanted = "application/pdf" if "pdf_image" in asset else asset["kind"]
        if not kind.startswith(wanted):
            raise RuntimeError(f"{asset['id']}: expected {wanted}, got {kind} from {asset['url']}")
        path.write_bytes(_from_pdf(content, asset["pdf_image"]) if "pdf_image" in asset else content)


def cut_clips(show, folder):
    """Turn each piece of footage into numbered pictures, which the drawings can show at an exact time."""
    for key, clip in show["clips"].items():
        frames = folder / key
        if not frames.is_dir():
            part = folder / f"{key}.part"
            shutil.rmtree(part, ignore_errors=True)
            part.mkdir(parents=True)
            run("ffmpeg", "-y", "-v", "error", "-ss", clip["from"], "-t", clip["dur"], "-i", clip["path"], "-an",
                "-vf", f"fps={clip['fps']},scale='min(960,iw)':-2", "-q:v", 3, part / "%04d.jpg")
            part.rename(frames)
        clip["paths"] = [str(p.resolve()) for p in sorted(frames.glob("*.jpg"))]
        if not clip["paths"]:
            raise RuntimeError(f"clip {key} has no pictures: is it past the end of the footage?")


def mouth(voice, fps=30):
    """How far the host's mouth is open in each frame, from the loudness of the voice."""
    size = RATE // fps
    padded = np.pad(voice, (0, -len(voice) % size)).reshape(-1, size)
    loud = np.sqrt((padded ** 2).mean(axis=1))
    level = np.percentile(loud[loud > 0.005], 90) if (loud > 0.005).any() else 1
    return [round(float(v), 2) for v in np.clip((loud / level - 0.08) * 1.1, 0, 1)]


def mix(voice, show, path):
    """Add the sound effects to the voice, then bring the mix to broadcast loudness."""
    raw = path.with_suffix(".raw.wav")
    sf.write(raw, voice + sound.effects(voice, show, RATE), RATE, subtype="FLOAT")
    # A real voice has sharp peaks, which would stop the loudness step short of its target, so even them out first.
    even = "acompressor=threshold=0.08:ratio=3:attack=3:release=120:knee=6"
    target = f"{even},loudnorm=I={LOUDNESS}:TP=-1.5:LRA=11"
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
    sources = [episode / "script.json", ROOT / "pronunciations.json", ROOT / "channel" / "narrate.py", ROOT / "channel" / "pitch.py", VOICE]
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
    for name, show, voiced in videos:
        cut_clips(show, build / "clips")
        show["mouth"] = mouth(voiced)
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
    for name, show, voice in videos:
        audio, silent, out = build / f"{name}.wav", build / f"{name}.silent.mp4", build / f"{name}.mp4"
        mix(voice, show, audio)
        run("node", RENDER, build / f"{name}.show.json", "video", silent)
        run("ffmpeg", "-y", "-i", silent, "-i", audio, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out)
        silent.unlink()
    run("node", ROOT / "scenes" / "thumbnail.mjs", episode, build)
    measured = {"long": qc.measure(build / "long.mp4", videos[0][1]),
                "shorts": [qc.measure(build / f"{name}.mp4", show) for name, show, _ in videos[1:]]}
    (build / "qc.json").write_text(json.dumps(measured, indent=2) + "\n", encoding="utf-8")
    shutil.copy(build / "qc.json", episode / "qc.json")
    return measured

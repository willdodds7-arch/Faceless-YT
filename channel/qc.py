"""Measure a finished video. The pass limits live in schemas/qc.schema.json."""
import hashlib
import re
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

from .words import align


def _ffmpeg(*args):
    result = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *map(str, args)], capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr[-2000:])
    return result.stderr


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True)
    return float(out.stdout)


def loudness(path):
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", _ffmpeg("-i", path, "-vn", "-af", "ebur128", "-f", "null", "-"))[-1])


def bad_picture(path):
    """Seconds of black, plus seconds where the picture stops moving for over two seconds."""
    log = _ffmpeg("-i", path, "-an", "-vf", "scale=480:-2,blackdetect=d=0.1:pix_th=0.05,freezedetect=n=0.0001:d=2", "-f", "null", "-")
    black = sum(float(v) for v in re.findall(r"black_duration:([\d.]+)", log))
    starts = [float(v) for v in re.findall(r"freeze_start: ([\d.]+)", log)]
    spans = [float(v) for v in re.findall(r"freeze_duration: ([\d.]+)", log)]
    if len(starts) > len(spans):
        spans.append(duration(path) - starts[-1])
    return black + sum(spans)


def longest_gap(cues):
    """Longest pause between spoken words, from the timed script."""
    words = sorted((w["start"], w["end"]) for c in cues for w in c["words"])
    return max((b[0] - a[1] for a, b in zip(words, words[1:])), default=0)


def transcript_match(path, cues, hear=None):
    """Listen to the finished file and compare it with the script, line by line."""
    if hear is None:
        from .narrate import recogniser
        hear = recogniser()
    wav = Path(path).with_suffix(".listen.wav")
    _ffmpeg("-y", "-i", path, "-vn", "-ac", 1, "-ar", 16000, wav)
    audio, rate = sf.read(wav, dtype="float32")
    wav.unlink()
    matched = total = 0
    for cue in cues:
        clip = audio[max(0, int((cue["start"] - 0.1) * rate)): int((cue["end"] + 0.25) * rate)]
        _, good, size = align(" ".join(w["word"] for w in cue["words"]), hear(np.asarray(clip), rate))
        matched, total = matched + good, total + size
    return matched / total if total else 0.0


def measure(path, show, hear=None):
    cues = sorted((c for c in show["cues"].values() if c["end"] > c["start"]), key=lambda c: c["start"])
    return {
        "sha256": hashlib.sha256(Path(path).read_bytes()).hexdigest(),
        "duration_seconds": round(duration(path), 2),
        "loudness_lufs": loudness(path),
        "longest_silence_seconds": round(longest_gap(cues), 2),
        "black_or_frozen_seconds": round(bad_picture(path), 2),
        "transcript_match": round(transcript_match(path, cues, hear), 4),
    }

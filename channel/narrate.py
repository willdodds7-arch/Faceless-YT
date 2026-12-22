"""Turn script.json into narration with a time for every word."""
import hashlib
import json
import re
from pathlib import Path

import numpy as np
import soundfile as sf

from . import models
from .words import align, fill_gaps

VOICE = "af_heart"
LANGUAGE = "en-us"
SPEED = 0.88  # A documentary pace, about 150 words a minute.
RATE = 24000
PAUSE = 0.5  # Seconds between lines.
LONG_PAUSE = 1.1  # Seconds where a line asks for a beat.
PRONUNCIATIONS = Path(__file__).resolve().parent.parent / "pronunciations.json"


def spoken_text(text, pronunciations):
    """Swap words the voice gets wrong for respellings, longest first."""
    for word in sorted(pronunciations, key=len, reverse=True):
        text = re.sub(rf"(?<!\w){re.escape(word)}(?!\w)", lambda _: pronunciations[word], text)
    return text


def trim(audio, threshold=0.004, keep=0.04):
    loud = np.flatnonzero(np.abs(audio) > threshold)
    if not loud.size:
        raise RuntimeError("the voice produced silence")
    pad = int(keep * RATE)
    return audio[max(0, loud[0] - pad): loud[-1] + pad]


def _speaker():
    from kokoro_onnx import Kokoro

    kokoro = Kokoro(str(models.fetch("kokoro-v1.0.onnx")), str(models.fetch("voices-v1.0.bin")))
    return lambda text: trim(kokoro.create(text, voice=VOICE, speed=SPEED, lang=LANGUAGE)[0])


def recogniser():
    """Return a function giving [(word, start, end)] for a mono clip."""
    import sherpa_onnx

    folder = models.parakeet()
    engine = sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=str(folder / "encoder.int8.onnx"), decoder=str(folder / "decoder.int8.onnx"),
        joiner=str(folder / "joiner.int8.onnx"), tokens=str(folder / "tokens.txt"),
        num_threads=4, model_type="nemo_transducer",
    )

    def hear(audio, rate):
        stream = engine.create_stream()
        stream.accept_waveform(rate, audio.astype(np.float32))
        engine.decode_stream(stream)
        words, length = [], len(audio) / rate
        for token, start in zip(stream.result.tokens, stream.result.timestamps):
            if words and not token.startswith(" "):
                words[-1][0] += token
            else:
                if words:
                    words[-1][2] = start
                words.append([token.strip(), start, length])
        return [tuple(word) for word in words]

    return hear


def narrate(episode, build):
    """Write narration.wav and timings.json for an episode, and return the timings."""
    script = json.loads((Path(episode) / "script.json").read_text(encoding="utf-8"))
    pronunciations = json.loads(PRONUNCIATIONS.read_text(encoding="utf-8"))
    build = Path(build)
    cache = build / "lines"
    cache.mkdir(parents=True, exist_ok=True)
    engines = []

    def say(text):
        """Speak and hear one line, reusing earlier work for lines that have not changed."""
        spoken = spoken_text(text, pronunciations)
        stem = cache / hashlib.sha256(f"{VOICE}|{SPEED}|{LANGUAGE}|{spoken}".encode()).hexdigest()[:24]
        wav, notes = stem.with_suffix(".wav"), stem.with_suffix(".json")
        if not notes.is_file():
            if not engines:
                engines.extend([_speaker(), recogniser()])
            audio = engines[0](spoken).astype(np.float32)
            sf.write(wav, audio, RATE, subtype="FLOAT")
            notes.write_text(json.dumps(engines[1](audio, RATE)), encoding="utf-8")
        return sf.read(wav, dtype="float32")[0], json.loads(notes.read_text(encoding="utf-8"))

    pieces, lines, clock, matched, total = [np.zeros(int(0.3 * RATE), np.float32)], [], 0.3, 0, 0
    for line in script["lines"]:
        audio, heard = say(line["text"])
        length = len(audio) / RATE
        words, good, size = align(line["text"], heard)
        fill_gaps(words, 0.0, length)
        matched, total = matched + good, total + size
        lines.append({
            "id": line["id"], "start": round(clock, 3), "end": round(clock + length, 3),
            "match": round(good / size, 3) if size else 1.0,
            "words": [{"word": w["word"], "start": round(clock + w["start"], 3),
                       "end": round(clock + w["end"], 3)} for w in words],
        })
        pause = np.zeros(int((LONG_PAUSE if line.get("beat") else PAUSE) * RATE), np.float32)
        pieces += [audio, pause]
        clock += (len(audio) + len(pause)) / RATE

    sf.write(build / "narration.wav", np.concatenate(pieces), RATE)
    timings = {"duration": round(clock, 3), "transcript_match": round(matched / total, 4), "lines": lines}
    (build / "timings.json").write_text(json.dumps(timings, indent=1), encoding="utf-8")
    return timings

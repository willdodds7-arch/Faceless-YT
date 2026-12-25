"""Turn script.json into narration with a time for every word."""
import hashlib
import json
import os
import re
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import get_context
from pathlib import Path

import numpy as np
import soundfile as sf
from num2words import num2words

from . import models, pitch
from .words import align, fill_gaps, normalise, share_times

# The host's own voice is private. This names a folder outside the repository holding recording.wav and recording.txt (its words).
PRIVATE = os.environ.get("HOST_VOICE_DIR")
VOICE = Path(PRIVATE) / "recording.wav" if PRIVATE else Path(__file__).resolve().parent.parent / "voices" / "host.wav"
QWEN = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"  # Apache 2.0. Used with the private voice. Pocket TTS and host.wav stand in without it.
QWEN_REVISION = "fd4b254389122332181a7c3db7f27e918eec64e3"  # A fixed version, so that the voice cannot change by itself.
TAKES = 4 if PRIVATE else 8  # The voice sometimes garbles a word or changes pitch, so a line can be spoken again.
BATCH = 8  # Lines the private voice speaks at once.
PACE = 260  # Words a minute. The private voice sometimes gabbles, and faster than this is hard to follow.
STEADY = 3.0 if PRIVATE else 1.0  # Stop at a take with every word right and at most this much unsteadiness, in semitones.
TEMPERATURE = 0.25  # Low, because higher values make the pitch wander.
RATE = 24000
PAUSE = 0.52  # Seconds between lines.
LONG_PAUSE = 1.0  # Seconds where a line asks for a beat.
PRONUNCIATIONS = Path(__file__).resolve().parent.parent / "pronunciations.json"


def spoken_text(text, pronunciations):
    """Swap words the voice gets wrong for respellings, longest first."""
    for word in sorted(pronunciations, key=len, reverse=True):
        text = re.sub(rf"(?<!\w){re.escape(word)}(?!\w)", lambda _: pronunciations[word], text)
    return re.sub(r"(\d{1,2}):(\d\d)|(\d+)(?:st|nd|rd|th)\b|\d[\d,]*(?:\.\d+)?", _number_words, text)


def _number_words(match):
    """The voice drops digits, so write numbers out: 193 becomes one hundred and ninety-three."""
    if match[1]:
        return f"{num2words(int(match[1]))} {num2words(int(match[2]))}"
    if match[3]:
        return num2words(int(match[3]), to="ordinal")
    raw = match[0].rstrip(",")
    tail = match[0][len(raw):]
    plain = raw.replace(",", "")
    year = "," not in raw and re.fullmatch(r"(19|20)\d\d", plain)
    return num2words(float(plain) if "." in plain else int(plain), to="year" if year else "cardinal") + tail


NUMBERS = {word for n in [*range(21), 30, 40, 50, 60, 70, 80, 90, 100, 1000, 10**6, 10**9] for word in normalise(num2words(n))}


def numbers(text):
    """The number words in a line, in order. A video must never say a wrong number."""
    return [token for token in normalise(text) if token in NUMBERS]


def trim(audio, threshold=0.004, keep=0.04):
    loud = np.flatnonzero(np.abs(audio) > threshold)
    if not loud.size:
        raise RuntimeError("the voice produced silence")
    pad = int(keep * RATE)
    return audio[max(0, loud[0] - pad): loud[-1] + pad]


def level(audio, target=0.07):
    """Bring every line to the same loudness, measured on the speech and not the gaps."""
    speech = audio[np.abs(audio) > 0.01]
    return audio * min(target / np.sqrt(np.mean(speech ** 2)), 0.95 / np.abs(audio).max()) if speech.size else audio


def _private_speaker():
    """Return a function that speaks a list of texts in the private voice, on this machine only."""
    import torch
    from qwen_tts import Qwen3TTSModel

    torch.set_num_threads(os.cpu_count() or 1)
    engine = Qwen3TTSModel.from_pretrained(os.environ.get("QWEN_TTS", QWEN), revision=QWEN_REVISION, device_map="cpu", dtype=torch.bfloat16)
    words = VOICE.with_suffix(".txt").read_text(encoding="utf-8").strip()
    prompt = engine.create_voice_clone_prompt(ref_audio=str(VOICE), ref_text=words)

    def speak(texts, seed):
        torch.manual_seed(seed)
        clips, rate = engine.generate_voice_clone(text=texts, language=["English"] * len(texts), voice_clone_prompt=prompt)
        if rate != RATE:
            raise RuntimeError(f"the voice came back at {rate} Hz, not {RATE}")
        return [trim(np.asarray(clip, dtype=np.float32)) for clip in clips]

    return speak


def _speaker():
    """Return a function that speaks text in the stand-in voice. A different seed gives a different take."""
    import sherpa_onnx as sherpa

    folder = models.pocket()
    parts = {name: str(folder / f"{name}.onnx") for name in ("lm_flow", "lm_main", "encoder", "decoder", "text_conditioner")}
    pocket = sherpa.OfflineTtsPocketModelConfig(**parts, vocab_json=str(folder / "vocab.json"),
                                                token_scores_json=str(folder / "token_scores.json"))
    engine = sherpa.OfflineTts(sherpa.OfflineTtsConfig(model=sherpa.OfflineTtsModelConfig(pocket=pocket, num_threads=1)))
    voice, rate = sf.read(VOICE, dtype="float32")

    def speak(text, seed):
        config = sherpa.GenerationConfig()
        config.reference_audio, config.reference_sample_rate = voice, rate
        config.num_steps = 5
        # Speak the whole line in one go. Split into sentences, each one lands on a different pitch.
        config.extra = {"seed": str(seed), "temperature": str(TEMPERATURE), "min_char_in_sentence": "400", "max_char_in_sentence": "400"}
        return trim(np.array(engine.generate(text, config).samples, dtype=np.float32))

    return speak


def recogniser(threads=4):
    """Return a function giving [(word, start, end)] for a mono clip."""
    import sherpa_onnx

    folder = models.parakeet()
    engine = sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=str(folder / "encoder.int8.onnx"), decoder=str(folder / "decoder.int8.onnx"),
        joiner=str(folder / "joiner.int8.onnx"), tokens=str(folder / "tokens.txt"),
        num_threads=threads, model_type="nemo_transducer",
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


def _judge(text, audio, hear):
    """Score a take as (words wrong, unsteadiness), lower being better, or None if it says a wrong number."""
    heard = hear(audio, RATE)
    _, good, size = align(text, heard)
    if numbers(text) != numbers(" ".join(word for word, _, _ in heard)):
        return None, heard
    rushed = max(0.0, len(text.split()) / (len(audio) / RATE) * 60 - PACE) / 15 if PRIVATE and len(text.split()) > 6 else 0.0
    return (size - good, pitch.unsteadiness(audio, RATE) + rushed), heard  # The right words matter most, then the steadiest pitch.


def _save(stem, audio, heard):
    sf.write(stem.with_suffix(".wav"), audio, RATE, subtype="FLOAT")
    stem.with_suffix(".json").write_text(json.dumps(heard), encoding="utf-8")


def best_take(text, spoken, speak, hear):
    """Speak a line until every word is heard back at a steady pitch, and keep the best take with every number right."""
    best = (None, None, None)
    for seed in range(1, TAKES + 1):
        audio = speak(spoken if seed % 2 else f"... {spoken}", seed)  # A run-up sometimes saves the first word.
        score, heard = _judge(text, audio, hear)
        if score and (best[0] is None or score < best[0]):
            best = (score, audio, heard)
        if score and score[0] == 0 and score[1] <= STEADY:
            break
    if best[0] is None:
        raise RuntimeError(f"the voice never said the numbers right in: {text}")
    return level(pitch.steady(best[1], RATE)), best[2]


def _record(jobs):
    """Speak lines in one process, saving each as it finishes. A job is (text, spoken, path without suffix)."""
    speak, hear = _speaker(), recogniser(threads=1)
    for text, spoken, stem in jobs:
        audio, heard = best_take(text, spoken, speak, hear)
        _save(stem, audio, heard)


def record_private(jobs, speak, hear):
    """Speak lines in the private voice, several at once because that is far faster, and speak the poor ones again.

    The voice holds its own pitch, and redrawing it would only cost quality, so a line keeps its best take as it is.
    """
    best, waiting = {}, sorted(jobs, key=lambda job: len(job[1]))  # Lines of one length together waste the least time.
    for seed in range(1, TAKES + 1):
        again = []
        for start in range(0, len(waiting), BATCH):
            batch = waiting[start:start + BATCH]
            for job, audio in zip(batch, speak([spoken for _, spoken, _ in batch], seed)):
                score, heard = _judge(job[0], audio, hear)
                if score and (job[2] not in best or score < best[job[2]][0]):
                    best[job[2]] = (score, audio, heard)
                if score and score[0] == 0 and score[1] <= STEADY or job[2] in best and seed == TAKES:
                    _save(job[2], level(best[job[2]][1]), best[job[2]][2])
                else:
                    again.append(job)
        waiting = again
    if waiting:
        raise RuntimeError("the voice never said the numbers right in: " + " / ".join(text for text, _, _ in waiting))


def narrate(episode, build):
    """Write narration.wav and timings.json for an episode, and return the timings."""
    script = json.loads((Path(episode) / "script.json").read_text(encoding="utf-8"))
    pronunciations = json.loads(PRONUNCIATIONS.read_text(encoding="utf-8"))
    build = Path(build)
    cache = build / "lines"
    cache.mkdir(parents=True, exist_ok=True)
    voice = hashlib.sha256(VOICE.read_bytes()).hexdigest()[:16]
    stems, jobs = [], []
    for line in script["lines"]:
        spoken = spoken_text(line["text"], pronunciations)
        stem = cache / hashlib.sha256(f"{voice}|{TAKES}|{STEADY}|{TEMPERATURE}|{pitch.TARGET}|{pitch.LIMIT}|{spoken}".encode()).hexdigest()[:24]
        stems.append(stem)
        if not stem.with_suffix(".json").is_file() and all(stem != job[2] for job in jobs):
            jobs.append((line["text"], spoken, stem))
    if jobs and PRIVATE:
        record_private(jobs, _private_speaker(), recogniser())
    elif jobs:
        # The speech model barely gains from extra threads, so several processes are much faster.
        models.pocket(), models.parakeet()
        count = min(os.cpu_count() or 1, len(jobs))
        with ProcessPoolExecutor(count, mp_context=get_context("spawn")) as pool:
            list(pool.map(_record, [jobs[i::count] for i in range(count)]))

    pieces, lines, clock, matched, total = [np.zeros(int(0.3 * RATE), np.float32)], [], 0.3, 0, 0
    for line, stem in zip(script["lines"], stems):
        audio = sf.read(stem.with_suffix(".wav"), dtype="float32")[0]
        heard = json.loads(stem.with_suffix(".json").read_text(encoding="utf-8"))
        length = len(audio) / RATE
        words, good, size = align(line["text"], heard)
        share_times(fill_gaps(words, 0.0, length))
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

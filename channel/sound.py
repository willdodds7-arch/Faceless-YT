"""Music and sound effects for an episode, made from scratch so there are no rights to clear."""
import re

import numpy as np

BPM = 112
CHORDS = {"C": (48, 52, 55), "F": (53, 57, 60), "G": (55, 59, 62), "A": (57, 60, 64)}
PROGRESSION = "CCFGCAFG"


def _hertz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def _time(seconds, rate):
    return np.arange(int(seconds * rate), dtype=np.float32) / rate


def _pluck(midi, rate, length=0.35, decay=0.07):
    t, f = _time(length, rate), _hertz(midi)
    wave = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * k / decay / 1.6) / k ** 1.4 for k in (1, 2, 3, 4))
    return wave * np.clip(t / 0.003, 0, 1)


def _wood(midi, rate):
    t, f = _time(0.4, rate), _hertz(midi)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t / 0.11) + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / 0.03)) * np.clip(t / 0.002, 0, 1)


def _bass(midi, rate):
    t, f = _time(0.4, rate), _hertz(midi)
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t / 0.16) * np.clip(t / 0.005, 0, 1)


def thud(rate, hertz=95, length=0.35):
    t = _time(length, rate)
    knock = np.random.default_rng(3).normal(size=t.size).astype(np.float32) * np.exp(-t / 0.012) * 0.35
    return np.sin(2 * np.pi * hertz * (t + 0.05 * np.exp(-t / 0.03))) * np.exp(-t / 0.07) + knock


def boom(rate):
    t = _time(1.8, rate)
    noise = np.cumsum(np.random.default_rng(5).normal(size=t.size))
    noise -= np.convolve(noise, np.ones(400) / 400, "same")
    return np.sin(2 * np.pi * (38 * t + 1.1 * (1 - np.exp(-t / 0.08)))) * np.exp(-t / 0.45) + 0.6 * noise / np.abs(noise).max() * np.exp(-t / 0.25)


def swish(rate):
    t = _time(0.3, rate)
    noise = np.random.default_rng(7).normal(size=t.size)
    smooth = np.convolve(noise, np.ones(6) / 6, "same") - np.convolve(noise, np.ones(40) / 40, "same")
    return smooth * np.sin(np.pi * t / 0.3) ** 2


def _add(track, sound, start, gain):
    first = int(start)
    if 0 <= first < len(track):
        part = sound[: len(track) - first]
        track[first: first + len(part)] += part * gain


def music(size, rate, seed=0):
    """A light, bouncy backing: plucked strings, a wooden marimba and a soft bass."""
    out, bar, rng = np.zeros(size, np.float32), 240 / BPM, np.random.default_rng(seed)
    made = {}

    def play(kind, note, when, gain):
        if (kind, note) not in made:
            made[kind, note] = kind(note, rate)
        _add(out, made[kind, note], when * rate, gain)

    for index in range(int(size / rate / bar) + 1):
        chord, start = CHORDS[PROGRESSION[(index + seed) % 8]], index * bar
        phrase = index // 8 % 3  # Every eight bars the backing thins out or fills in, so it does not nag.
        for step in range(8):
            when = start + step * bar / 8
            if step in (0, 4):
                play(_bass, chord[0] - 12 + (7 if step == 4 else 0), when, 0.5)
            if step % 2 and phrase != 1:
                play(_pluck, chord[(step // 2 + int(rng.integers(2))) % 3] + 12, when, 0.45)
            if step in (2, 6) and phrase != 2:
                for note in chord:
                    play(_wood, note + 12, when, 0.18)
    fade = np.clip(np.minimum(np.arange(size) / rate / 0.5, (size - np.arange(size)) / rate / 2.5), 0, 1)
    return out * fade.astype(np.float32)


def cues(show):
    """When something lands on screen: a list of (seconds, "stamp" | "boom" | "swish")."""
    def when(scene, ref):
        if not isinstance(ref, str):
            return scene["start"] + (ref or 0)
        line, _, word = ref.partition(":")
        cue = show["cues"][line]
        bare = lambda text: re.sub(r"[^a-z0-9]", "", text.lower())
        return next(w["start"] for w in cue["words"] if bare(w["word"]) == word) if word else cue["start"]

    found = [(scene["start"], "swish") for scene in show["scenes"][1:]]
    for scene in show["scenes"]:
        data = {**scene["data"], **(scene["data"].get("tall", {}) if show["format"] == "tall" else {})}
        for item in data.get("items", []):
            kind = "stamp" if item["kind"] == "stamp" else "boom" if item.get("name") == "impact" else None
            if kind:
                found.append((when(scene, item.get("at")) + (0.1 if kind == "stamp" else 0), kind))
        for shot in data.get("shots", [])[1:]:
            found.append((when(scene, shot.get("at")), "swish"))
    return sorted((round(t, 3), kind) for t, kind in found if 0 <= t < show["duration"])


def backing(voice, show, rate, seed=0):
    """Music and effects to lay under `voice`, already set to the right level and ducked beneath the words."""
    level = np.sqrt(np.mean(voice[np.abs(voice) > 0.01] ** 2))
    tune = music(len(voice), rate, seed)
    tune *= level * 0.30 / np.sqrt(np.mean(tune ** 2))
    window = int(0.12 * rate)
    loud = np.sqrt(np.convolve(voice ** 2, np.ones(window) / window, "same").clip(0))
    tune *= 1 - 0.6 * np.clip(loud / level, 0, 1).astype(np.float32)
    effects = np.zeros(len(voice), np.float32)
    kinds = {"stamp": (thud(rate), 1.5), "boom": (boom(rate), 2.6), "swish": (swish(rate), 0.9)}
    for start, kind in cues(show):
        sound, gain = kinds[kind]
        _add(effects, sound, start * rate, gain * level)
        if kind == "boom":  # Let the crash have the room to itself.
            first = int(start * rate)
            tune[first: first + int(3.5 * rate)] *= np.linspace(0, 1, len(tune[first: first + int(3.5 * rate)])) ** 3
    return tune + effects

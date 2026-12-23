"""Sound effects for an episode, made from scratch so there are no rights to clear. There is no music.

A stage scene asks for effects by name: `"sfx": [{"name": "boing", "at": "l8:tray", "after": 0.2, "gain": 1}]`.
Use them sparingly: one every half minute or so, on a joke or a fact that should land.
"""
import re

import numpy as np


def _time(seconds, rate):
    return np.arange(int(seconds * rate)) / rate


def _noise(t, seed):
    return np.random.default_rng(seed).normal(size=t.size)


def _smooth(x, width):
    return np.convolve(x, np.ones(max(1, int(width))) / max(1, int(width)), "same")


def _band(x, rate, low, high):
    """Keep the part of a sound between two pitches."""
    spectrum, hertz = np.fft.rfft(x), np.fft.rfftfreq(x.size, 1 / rate)
    keep = 1 / (1 + (low / np.maximum(hertz, 1)) ** 4) / (1 + (hertz / high) ** 4)
    return np.fft.irfft(spectrum * keep, x.size)


def _sweep(hertz, rate):
    """A phase that follows a changing pitch."""
    return 2 * np.pi * np.cumsum(hertz) / rate


def _at(pieces, seconds, rate):
    """Lay out (start, sound) pairs on a silent stretch."""
    out = np.zeros(int(seconds * rate))
    for start, sound in pieces:
        first = int(start * rate)
        part = sound[: max(0, out.size - first)]
        out[first: first + part.size] += part
    return out


def _even(x, drive=4):
    """Round off the first sharp click, so the rest can be heard."""
    return np.tanh(drive * x / np.abs(x).max())


def _room(x, rate, seconds=0.5, wet=0.25, seed=9):
    """The echo of a big hall."""
    t = _time(seconds, rate)
    tail = _smooth(_noise(t, seed), 3) * np.exp(-t / (seconds / 4))
    size = x.size + tail.size
    echo = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(tail, size), size)
    return np.pad(x, (0, tail.size)) + wet * echo * np.abs(x).max() / max(np.abs(echo).max(), 1e-9)


def stamp(rate):
    t = _time(0.4, rate)
    return np.sin(_sweep(80 + 60 * np.exp(-t / 0.02), rate)) * np.exp(-t / 0.07) + _band(_noise(t, 3), rate, 300, 4000) * np.exp(-t / 0.012) * 0.5


def boom(rate):
    """The deep hit under a dramatic reveal."""
    t = _time(1.6, rate)
    body = np.tanh(2.2 * np.sin(_sweep(46 + 75 * np.exp(-t / 0.045), rate)) * np.exp(-t / 0.42))
    return body + 0.25 * _band(_noise(t, 5), rate, 100, 1500) * np.exp(-t / 0.05)


def clang(rate):
    """A steel pipe, dropped on concrete, that has not finished falling."""
    def hit(size, seed):
        t = _time(1.7, rate)
        ring = sum(a * np.sin(2 * np.pi * 412 * k * t + k) * np.exp(-t * d) for k, a, d in
                   [(1, 1, 2.6), (2.76, 0.9, 3.2), (5.4, 0.7, 4.5), (8.93, 0.45, 7), (1.012, 0.7, 2.6), (13.3, 0.25, 11)])
        return size * (ring + 1.6 * _band(_noise(t, seed), rate, 900, 9000) * np.exp(-t / 0.008))
    return _room(_even(_at([(0, hit(1, 1)), (0.36, hit(0.55, 2)), (0.58, hit(0.34, 3)), (0.72, hit(0.2, 4)), (0.81, hit(0.12, 5))], 2.4, rate)), rate, 0.7, 0.35)


def trombone(rate):
    """Four sinking notes on a muted trombone."""
    def note(hertz, seconds, fall=0.0):
        t = _time(seconds, rate)
        pitch = hertz * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * t) * np.clip(t / 0.2, 0, 1)) * (1 - fall * (t / seconds) ** 2)
        phase, open_ = _sweep(pitch, rate), 0.55 + 0.45 * np.sin(np.pi * np.clip(t / seconds, 0, 1)) ** 0.5
        wave = sum(np.sin(k * phase) * open_ ** (k / 2) / k ** 0.75 for k in range(1, 12))
        return _band(wave, rate, 250, 2600) * np.clip(t / 0.04, 0, 1) * np.clip((seconds - t) / 0.06, 0, 1)
    return _room(_at([(0, note(293.7, 0.3)), (0.33, note(277.2, 0.3)), (0.66, note(261.6, 0.3)), (0.99, note(246.9, 1.1, 0.09))], 2.2, rate), rate, 0.4, 0.2)


def crickets(rate):
    t = _time(2.6, rate)
    out = np.zeros(t.size)
    for pitch, beat, shift, size in [(4350, 1.25, 0, 1), (4820, 1.05, 0.43, 0.45)]:
        u = (t + shift) % beat
        out += size * np.sin(2 * np.pi * pitch * t) * np.clip(np.sin(2 * np.pi * 19 * u), 0, 1) ** 1.5 * (u < 0.42)
    return out * np.clip(t / 0.1, 0, 1) * np.clip((2.6 - t) / 0.5, 0, 1)


def boing(rate):
    t = _time(0.95, rate)
    phase = _sweep(150 + 130 * np.exp(-t / 0.5) * (1 + 0.55 * np.sin(2 * np.pi * (15 - 6 * t) * t)), rate)
    return (np.sin(phase) + 0.5 * np.sin(2 * phase) + 0.3 * np.sin(3 * phase)) * np.exp(-t / 0.3) * np.clip(t / 0.004, 0, 1)


def scratch(rate):
    """A needle dragged off a record."""
    t = _time(0.62, rate)
    speed = np.where(t < 0.2, np.sin(np.pi * t / 0.2), np.where(t < 0.3, 0.05, 1.3 * np.exp(-(t - 0.3) / 0.16)))
    groove = _smooth(_noise(t, 11), 3)
    place = np.cumsum(speed) / rate * 9000 % (t.size - 1)
    return (np.interp(place, np.arange(t.size), groove) + 0.7 * np.sin(_sweep(200 + 900 * speed, rate)) * _smooth(_noise(t, 12), 40) * 5) * np.clip(speed, 0, 1) ** 0.7


def ding(rate):
    t = _time(1.3, rate)
    return sum(a * np.sin(2 * np.pi * 1568 * k * t) * np.exp(-t * d) for k, a, d in [(1, 1, 3.4), (2.41, 0.35, 6), (3.9, 0.2, 11)]) * np.clip(t / 0.002, 0, 1)


def kaching(rate):
    """A cash register: the drawer, then the bell."""
    t = _time(0.09, rate)
    clack = _band(_noise(t, 21), rate, 1200, 7000) * np.exp(-t / 0.014)
    return _at([(0, clack), (0.09, clack), (0.17, 0.5 * ding(rate)), (0.23, 0.45 * ding(rate))], 1.4, rate)


def sparkle(rate):
    def bell(hertz):
        t = _time(0.7, rate)
        return (np.sin(2 * np.pi * hertz * t) + 0.3 * np.sin(2 * np.pi * hertz * 2.76 * t)) * np.exp(-t / 0.16) * np.clip(t / 0.002, 0, 1)
    return _room(_at([(i * 0.055, bell(h)) for i, h in enumerate([1319, 1568, 1976, 2349, 2637, 3136])], 1.1, rate), rate, 0.5, 0.2)


def buzzer(rate):
    t = _time(0.6, rate)
    wave = np.sign(np.sin(2 * np.pi * 155 * t)) + np.sign(np.sin(2 * np.pi * 164 * t))
    return _band(wave, rate, 90, 1900) * np.clip(t / 0.01, 0, 1) * np.clip((0.6 - t) / 0.05, 0, 1)


def pop(rate):
    t = _time(0.13, rate)
    return np.sin(_sweep(380 + 900 * (t / 0.13) ** 2, rate)) * np.sin(np.pi * t / 0.13) ** 0.6


def whoosh(rate):
    t = _time(0.42, rate)
    x = _noise(t, 7)
    return (_smooth(x, 5) - _smooth(x, 50)) * np.sin(np.pi * t / 0.42) ** 2.4


def slide(rate):
    """A slide whistle, going down."""
    t = _time(1.0, rate)
    phase = _sweep(1500 * 0.24 ** (t / 1.0) * (1 + 0.012 * np.sin(2 * np.pi * 7 * t)), rate)
    return (np.sin(phase) + 0.12 * np.sin(3 * phase) + 0.03 * _noise(t, 14)) * np.clip(t / 0.03, 0, 1) * np.clip((1.0 - t) / 0.08, 0, 1)


def shutter(rate):
    t = _time(0.06, rate)
    click = _band(_noise(t, 15), rate, 1500, 9000) * np.exp(-t / 0.009)
    return _at([(0, click), (0.085, 0.8 * click), (0.1, 0.3 * stamp(rate))], 0.5, rate)


def flush(rate):
    t = _time(2.3, rate)
    low = _band(_noise(t, 16), rate, 180, 2600)
    gurgle = 1 + 0.6 * np.sin(_sweep(7 + 5 * np.sin(2 * np.pi * 0.8 * t), rate))
    return low * np.clip(t / 0.12, 0, 1) * np.where(t < 1.1, 1, np.exp(-(t - 1.1) / 0.35)) * np.where(t > 0.8, gurgle, 1)


def creak(rate):
    t = _time(0.9, rate)
    pulse = np.sin(_sweep(34 + 26 * np.sin(np.pi * t / 0.9), rate)) ** 24
    return _band(pulse * _noise(t, 17), rate, 380, 2400) * np.sin(np.pi * t / 0.9) ** 0.5


def choir(rate):
    """Light from above."""
    t = _time(2.6, rate)
    out = np.zeros(t.size)
    for i, hertz in enumerate([261.6, 329.6, 392.0, 523.3, 659.3]):
        for voice in range(3):
            pitch = hertz * (1 + 0.004 * (voice - 1) + 0.004 * np.sin(2 * np.pi * (4.6 + 0.3 * voice) * t + i))
            phase = _sweep(pitch, rate)
            out += sum(np.sin(k * phase + voice) * np.exp(-((k * hertz - 750) / 520) ** 2) for k in range(1, 7))
    return _room(out * np.clip(t / 0.5, 0, 1) * np.clip((2.6 - t) / 0.9, 0, 1), rate, 0.9, 0.4)


def crash(rate):
    """Something big, off the back of something moving."""
    t = _time(1.1, rate)
    bangs = [(0, 1.0), (0.13, 0.7), (0.3, 0.5), (0.43, 0.35), (0.62, 0.2)]
    rattle = _band(_noise(t, 18), rate, 250, 5000) * np.exp(-t / 0.2)
    return _even(_at([(0, 0.6 * rattle)] + [(s, g * stamp(rate)) for s, g in bangs], 1.3, rate))


# How loud each effect's peak sits against the voice.
EFFECTS = {
    "stamp": (stamp, 1.0), "boom": (boom, 1.25), "clang": (clang, 0.8), "trombone": (trombone, 0.6), "crickets": (crickets, 0.3), "boing": (boing, 0.7),
    "scratch": (scratch, 0.85), "ding": (ding, 0.5), "kaching": (kaching, 0.65), "sparkle": (sparkle, 0.4), "buzzer": (buzzer, 0.45), "pop": (pop, 0.55),
    "whoosh": (whoosh, 0.5), "slide": (slide, 0.4), "shutter": (shutter, 0.8), "flush": (flush, 0.6), "creak": (creak, 0.6), "choir": (choir, 0.5), "crash": (crash, 1.0),
}


def cues(show):
    """When each effect plays: a list of (seconds, name, gain)."""
    def when(scene, ref):
        if not isinstance(ref, str):
            return scene["start"] + (ref or 0)
        line, _, word = ref.partition(":")
        cue = show["cues"][line]
        bare = lambda text: re.sub(r"[^a-z0-9]", "", text.lower())
        return next(w["start"] for w in cue["words"] if bare(w["word"]) == word) if word else cue["start"]

    found = []
    for scene in show["scenes"]:
        data = {**scene["data"], **(scene["data"].get("tall", {}) if show["format"] == "tall" else {})}
        for effect in data.get("sfx", []):
            if effect["name"] not in EFFECTS:
                raise ValueError(f"{scene['id']}: no sound effect called {effect['name']}")
            start = when(scene, effect.get("at"))
            if scene["start"] - 0.01 <= start < scene["end"]:  # In a Short, a cue from a line that was left out stays silent.
                found.append((start + effect.get("after", 0), effect["name"], effect.get("gain", 1)))
        for item in data.get("items", []):
            kind = "stamp" if item["kind"] == "stamp" else "boom" if item.get("name") == "impact" else None
            if kind:
                found.append((when(scene, item.get("at")) + (0.1 if kind == "stamp" else 0), kind, 1))
    return sorted((round(t, 3), name, gain) for t, name, gain in found if 0 <= t < show["duration"])


def effects(voice, show, rate):
    """The effects to lay beside `voice`, set against how loud the voice is."""
    loud = np.percentile(np.abs(voice), 99.5) if np.any(voice) else 0.0
    out, made = np.zeros(len(voice), np.float32), {}
    for start, name, gain in cues(show):
        if name not in made:
            sound, level = EFFECTS[name][0](rate), EFFECTS[name][1]
            made[name] = (sound / np.abs(sound).max() * level).astype(np.float32)
        first = int(start * rate)
        part = made[name][: len(out) - first]
        out[first: first + len(part)] += part * gain * loud
    return out

"""Measure the pitch of the host's voice, and keep it steady from line to line."""
import os

import numpy as np
import parselmouth
from parselmouth.praat import call

TARGET = 122 if os.environ.get("HOST_VOICE_DIR") else 85  # Hz. Where the private voice, or the stand-in, naturally sits.
FLOOR, CEILING = 55, 350
LIMIT = 6  # Semitones. Swings are eased towards this, so nothing squeaks or drops away.


def _semitones(hertz):
    return 12 * np.log2(np.asarray(hertz) / TARGET)


def track(audio, rate):
    """Pitch in semitones from the target, for every voiced hundredth of a second."""
    pitch = parselmouth.Sound(audio.astype(np.float64), rate).to_pitch_ac(time_step=0.01, pitch_floor=FLOOR, pitch_ceiling=CEILING)
    hertz = pitch.selected_array["frequency"]
    return _semitones(hertz[hertz > 0])


def measure(audio, rate):
    """Return (how far the line sits from the target, how much it swings), in semitones."""
    voiced = track(audio, rate)
    return (float(np.median(voiced)), float(voiced.std())) if voiced.size else (0.0, 0.0)


def unsteadiness(audio, rate):
    """Lower is better: a take on the target pitch with the ups and downs of ordinary speech scores near 0."""
    centre, swing = measure(audio, rate)
    return abs(centre) + max(0.0, swing - 2.2)


def steady(audio, rate):
    """Move a line onto the target pitch and ease its widest swings, without changing the timing."""
    sound = parselmouth.Sound(audio.astype(np.float64), rate)
    centre, _ = measure(audio, rate)
    manipulation = call(sound, "To Manipulation", 0.01, FLOOR, CEILING)
    tier = call(manipulation, "Extract pitch tier")
    count = call(tier, "Get number of points")
    points = [(call(tier, "Get time from index", i), call(tier, "Get value at index", i)) for i in range(1, count + 1)]
    if not points:
        return audio
    call(tier, "Remove points between", 0, sound.duration)
    for time, hertz in points:
        eased = LIMIT * np.tanh((_semitones(hertz) - centre) / LIMIT)
        call(tier, "Add point", time, TARGET * 2 ** (eased / 12))
    call([tier, manipulation], "Replace pitch tier")
    out = call(manipulation, "Get resynthesis (overlap-add)").values[0].astype(np.float32)
    return np.pad(out, (0, max(0, len(audio) - len(out))))[: len(audio)]

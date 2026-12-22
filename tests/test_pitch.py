import numpy as np

from channel import pitch
from channel.narrate import RATE, best_take


def tone(hertz, seconds=1.5):
    """A buzzy, speech-like tone. `hertz` may change over time."""
    hertz = np.broadcast_to(np.asarray(hertz, dtype=float), int(seconds * RATE))
    phase = 2 * np.pi * np.cumsum(hertz) / RATE
    return (sum(np.sin(k * phase) / k for k in range(1, 12)) * 0.2).astype(np.float32)


def test_a_line_on_the_wrong_pitch_is_moved_to_the_target():
    high = tone(pitch.TARGET * 2 ** (4 / 12))
    assert abs(pitch.measure(high, RATE)[0] - 4) < 0.3
    fixed = pitch.steady(high, RATE)
    assert len(fixed) == len(high)
    assert abs(pitch.measure(fixed, RATE)[0]) < 0.3


def test_the_steadiest_take_with_every_word_wins():
    takes = {1: pitch.TARGET * 1.5, 2: pitch.TARGET * 1.02, 3: pitch.TARGET}
    said = {1: "one two", 2: "one two", 3: "one"}
    spoken = []

    def speak(_, seed):
        spoken.append(seed)
        return tone(takes[seed])

    def hear(_, rate):
        return [(w, i * 0.2, i * 0.2 + 0.2) for i, w in enumerate(said[spoken[-1]].split())]

    _, heard = best_take("one two", "one two", speak, hear)
    assert spoken == [1, 2]  # The first take was off pitch, the second was good enough to stop.
    assert [w for w, _, _ in heard] == ["one", "two"]

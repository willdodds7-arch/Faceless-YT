import subprocess

import pytest

from channel import qc


def clip(path, picture, volume="-14dB"):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", picture, "-f", "lavfi", "-i",
                    f"sine=f=440:d=8,volume={volume}", "-t", "8", "-shortest", "-c:v", "libx264", "-preset", "ultrafast", str(path)], check=True)
    return path


MOVING = "testsrc2=s=320x180:r=30:d=8"


def test_moving_picture_is_clean(tmp_path):
    assert qc.bad_picture(clip(tmp_path / "a.mp4", MOVING)) == 0


@pytest.mark.parametrize("picture", ["color=black:s=320x180:r=30:d=8", "testsrc2=s=320x180:r=30:d=2,tpad=stop_mode=clone:stop_duration=6"])
def test_black_and_frozen_pictures_are_caught(tmp_path, picture):
    assert qc.bad_picture(clip(tmp_path / "a.mp4", picture)) > 4


def test_quiet_audio_measures_lower(tmp_path):
    loud, quiet = clip(tmp_path / "a.mp4", MOVING), clip(tmp_path / "b.mp4", MOVING, "-34dB")
    assert qc.loudness(loud) - qc.loudness(quiet) == pytest.approx(20, abs=0.5)


def test_missing_speech_lowers_the_match(tmp_path):
    cues = [{"start": 0.2, "end": 3, "words": [{"word": w, "start": 0, "end": 1} for w in "the test was not required".split()]}]
    path = clip(tmp_path / "a.mp4", MOVING)
    assert qc.transcript_match(path, cues, lambda audio, rate: [("the", 0, 1), ("test", 1, 2), ("was", 2, 3), ("not", 3, 4), ("required", 4, 5)]) == 1
    assert qc.transcript_match(path, cues, lambda audio, rate: [("the", 0, 1), ("test", 1, 2)]) == 0.4


def test_longest_gap():
    cues = [{"words": [{"start": 0, "end": 1}, {"start": 1.1, "end": 2}]}, {"words": [{"start": 4.5, "end": 5}]}]
    assert qc.longest_gap(cues) == 2.5

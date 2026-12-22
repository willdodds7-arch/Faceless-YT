import re
import numpy as np
import pytest

from channel.narrate import best_take
from channel.show import build_long, build_short, captions
from channel.words import align, fill_gaps, normalise, share_times


@pytest.mark.parametrize("written, heard", [
    ("It hit at 193 miles per hour.", "it hit at 193 mph"),
    ("eleven percent", "11%"),
    ("$264 million", "264 million dollars"),
    ("108,000 feet", "108,000 ft"),
    ("on September eighth", "on September 8th"),
    ("5.7 seconds", "five point seven seconds"),
    ("It’s an O-ring", "its an o ring"),
    ("it brakes hard", "it breaks hard"),
    ("G'day. It's early", "J Day, it's early"),
    ("G'day", "Gidday"),
])
def test_spoken_forms_agree(written, heard):
    assert normalise(written) == normalise(heard)


def test_different_words_do_not_agree():
    assert normalise("did open") != normalise("did not open")


def heard(text, step=0.5):
    return [(w, i * step, (i + 1) * step) for i, w in enumerate(text.split())]


def test_missed_word_lowers_the_match_and_still_gets_a_time():
    words, matched, total = align("the test was not required", heard("the test was required"))
    assert (matched, total) == (4, 5)
    fill_gaps(words, 0, 2)
    assert all(w["start"] is not None and w["end"] >= w["start"] for w in words)


def test_a_garbled_line_is_spoken_again():
    takes = {1: "the was not required", 2: "the test was not required", 3: "never reached"}
    asked = []

    def speak(text, seed):
        asked.append(seed)
        return np.zeros(24000 + seed, np.float32)

    audio, words = best_take("the test was not required", "", speak, lambda audio, rate: heard(takes[len(audio) - 24000]))
    assert len(audio) == 24002 and asked == [1, 2] and len(words) == 5


def test_added_word_lowers_the_match():
    _, matched, total = align("it did open", heard("it did not open"))
    assert (matched, total) == (3, 4)


@pytest.fixture
def timed(tmp_path):
    import json
    from pathlib import Path
    sample = Path(__file__).parent / "fixtures" / "001-example-footbridge"
    clock, lines = 0.3, []
    for line in json.loads((sample / "script.json").read_text())["lines"]:
        words = [{"word": w, "start": clock + i * 0.4, "end": clock + (i + 1) * 0.4} for i, w in enumerate(line["text"].split())]
        lines.append({"id": line["id"], "start": clock, "end": words[-1]["end"], "words": words})
        clock = words[-1]["end"] + 0.5
    return sample, {"duration": clock, "lines": lines}, json.loads((sample / "script.json").read_text())["shorts"]


def test_long_video_has_no_gaps_between_scenes(timed):
    sample, timings, _ = timed
    show = build_long(sample, timings, "assets")
    assert show["scenes"][0]["start"] == 0
    assert all(a["end"] == b["start"] for a, b in zip(show["scenes"], show["scenes"][1:]))
    assert show["scenes"][-1]["end"] == show["duration"]


def test_short_keeps_only_its_lines(timed):
    sample, timings, shorts = timed
    show, segments = build_short(sample, timings, "assets", shorts[2])  # l3 then l5
    assert [s["id"] for s in show["scenes"]] == ["sc1", "sc3"]
    assert len(segments) == 2
    assert show["cues"]["l1"]["end"] == 0  # Earlier in the scene, so already on screen.
    assert show["cues"]["l5"]["start"] > show["cues"]["l3"]["end"]


def test_captions_are_timed_and_short(timed):
    text = captions(timed[1]["lines"])
    assert text.startswith("1\n00:00:00,300 --> ")
    assert max(len(line) for line in text.splitlines()) <= 50


def test_private_voice_speaks_poor_lines_again(tmp_path, monkeypatch):
    from channel import narrate

    monkeypatch.setattr(narrate.pitch, "unsteadiness", lambda audio, rate: 0.0)
    jobs = [("It fell 80 feet.", "It fell eighty feet.", tmp_path / "a"), ("Nobody looked.", "Nobody looked.", tmp_path / "b")]
    takes = {("It fell eighty feet.", 1): (1.0, "it fell eighteen feet"), ("It fell eighty feet.", 2): (2.0, "it fell 80 feet"), ("Nobody looked.", 1): (3.0, "nobody looked")}
    words = dict(takes.values())
    calls = []

    def speak(texts, seed):
        calls.append(list(texts))
        return [np.array([takes[text, seed][0]]) for text in texts]

    narrate.record_private(jobs, speak, lambda audio, rate: heard(words[float(audio[0])]))
    assert calls == [["Nobody looked.", "It fell eighty feet."], ["It fell eighty feet."]]
    assert "80" in (tmp_path / "a.json").read_text()


def test_captions_never_overlap():
    words = [{"word": w, "start": i * 0.3, "end": i * 0.3 + 0.3} for i, w in enumerate(["seven"] * 60)]
    times = re.findall(r"(\S+) --> (\S+)", captions([{"words": words[:30]}, {"words": words[30:]}]))
    assert len(times) > 2 and all(end <= start for (_, end), (start, _) in zip(times, times[1:]))


def test_numbers_written_differently_still_agree_but_wrong_ones_do_not():
    def missed(text, spoken):
        _, good, size = align(text, [(w, i, i + 1) for i, w in enumerate(spoken.split())])
        return size - good

    assert missed("about 223 million dollars on it.", "about $223 million on it.") == 0
    assert missed("By 7:28, it fell.", "By 7.28, it fell.") == 0
    assert missed("about 223 million dollars on it.", "about $233 million on it.") > 0
    assert missed("By 7:28, it fell.", "By 7.38, it fell.") > 0
    assert missed("It was 7.28 metres.", "It was 7:28 metres.") > 0


def test_dates_are_spelled_out_for_the_voice():
    from channel.narrate import spoken_text

    assert spoken_text("On the 23rd, at 7:28, 193 went.", {}) == "On the twenty-third, at seven twenty-eight, one hundred and ninety-three went."
    assert spoken_text("The 1st and the 30th.", {}) == "The first and the thirtieth."


def test_words_heard_as_one_share_its_time():
    words = [{"word": w, "start": a, "end": b} for w, a, b in [("about", 0, 1), ("223", 1, 3), ("million", 1, 3), ("dollars", 1, 3), ("on", 3, 4)]]
    share_times(words)
    assert (words[0]["end"], words[1]["start"], words[3]["end"], words[4]["start"]) == (1, 1, 3, 3)
    assert all(a["end"] == b["start"] for a, b in zip(words, words[1:]))
    assert words[1]["end"] - words[1]["start"] > words[2]["end"] - words[2]["start"]

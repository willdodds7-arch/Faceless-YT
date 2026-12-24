import json

import numpy as np
import pytest

from channel import sound
from channel.produce import mouth
from channel.show import build_long

RATE = 24000
SHOW = {"format": "wide", "duration": 12, "cues": {"l1": {"start": 1, "end": 3, "words": [{"word": "It's", "start": 1, "end": 1.4}, {"word": "WRONG.", "start": 2, "end": 3}]},
                                                 "l2": {"start": 1e9, "end": 1e9, "words": [{"word": "Never", "start": 1e9, "end": 1e9}]}},
        "scenes": [{"id": "sc1", "start": 0, "end": 5, "data": {"sfx": [{"name": "boing", "at": "l1:wrong", "after": 0.5}, {"name": "ding", "at": "l2:never"}], "items": [{"kind": "stamp", "at": "l1:wrong"}]}},
                   {"id": "sc2", "start": 5, "end": 12, "data": {"items": [{"kind": "prop", "name": "impact"}]}}]}


def test_effects_land_on_their_words_and_left_out_lines_stay_silent():
    assert sound.cues(SHOW) == [(2.1, "stamp", 1), (2.5, "boing", 1), (5, "boom", 1)]


def test_there_is_nothing_under_the_voice_but_the_effects():
    voice = np.zeros(12 * RATE, np.float32)
    voice[: 8 * RATE] = 0.2 * np.sin(np.arange(8 * RATE) / 20)
    out = sound.effects(voice, SHOW, RATE)
    assert np.abs(out[: int(2.1 * RATE)]).max() == 0
    assert np.abs(out[int(2.5 * RATE): int(2.9 * RATE)]).max() > 0.05
    assert np.abs(out[8 * RATE:]).max() == 0


@pytest.mark.parametrize("name", sound.EFFECTS)
def test_every_effect_makes_a_short_clean_sound(name):
    made = sound.EFFECTS[name][0](RATE)
    assert 0.05 * RATE < made.size < 4 * RATE
    assert np.isfinite(made).all() and np.abs(made).max() > 0


def test_an_unknown_effect_is_an_error():
    scene = {"id": "sc1", "start": 0, "end": 5, "data": {"sfx": [{"name": "kazoo", "at": 1}]}}
    with pytest.raises(ValueError, match="kazoo"):
        sound.cues({**SHOW, "scenes": [scene]})


def test_mouth_opens_with_the_voice():
    shape = mouth(np.concatenate([np.zeros(24000, np.float32), 0.1 * np.ones(24000, np.float32)]))
    assert len(shape) == 60 and max(shape[:29]) == 0 and min(shape[31:]) > 0.9


def test_footage_in_a_scene_is_cut_to_length(tmp_path):
    lines = [{"id": "l1", "start": 0.3, "end": 2, "words": []}]
    files = {"storyboard": {"scenes": [{"id": "sc1", "type": "archive_image", "line_ids": ["l1"], "asset_ids": ["a1"], "data": {"shots": [{"asset": "a1", "from": 3, "dur": 2.5}]}}]},
             "assets": {"assets": [{"id": "a1", "kind": "video", "credit": "NASA"}]}, "metadata": {"title": "x"}}
    for name, data in files.items():
        (tmp_path / f"{name}.json").write_text(json.dumps(data))
    show = build_long(tmp_path, {"duration": 3, "lines": lines}, tmp_path)
    assert show["scenes"][0]["data"]["shots"][0]["key"] == "a1-3-2.5"
    assert show["clips"]["a1-3-2.5"]["from"] == 3

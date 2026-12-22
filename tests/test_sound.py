import json

import numpy as np

from channel import sound
from channel.produce import mouth
from channel.show import build_long

SHOW = {"format": "wide", "duration": 12, "cues": {"l1": {"start": 1, "end": 3, "words": [{"word": "It's", "start": 1, "end": 1.4}, {"word": "WRONG.", "start": 2, "end": 3}]}},
        "scenes": [{"id": "sc1", "start": 0, "data": {"items": [{"kind": "stamp", "text": "NO", "at": "l1:wrong"}, {"kind": "prop", "name": "impact", "at": 5}]}},
                   {"id": "sc2", "start": 8, "data": {}}]}


def test_effects_land_with_the_picture():
    assert sound.cues(SHOW) == [(2.1, "stamp"), (5, "boom"), (8, "swish")]


def test_music_drops_under_the_voice():
    rate = 24000
    voice = np.zeros(12 * rate, np.float32)
    voice[6 * rate:] = 0.1 * np.sin(np.arange(6 * rate) * 0.1)
    backing = sound.backing(voice, {**SHOW, "scenes": [{"id": "sc1", "start": 0, "data": {}}]}, rate)
    level = lambda a: np.sqrt(np.mean(a ** 2))
    assert len(backing) == len(voice)
    assert level(backing[7 * rate: 9 * rate]) < 0.6 * level(backing[2 * rate: 4 * rate])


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

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from channel.checks import check_episode

ROOT = Path(__file__).parent.parent
FIXTURES = Path(__file__).parent / "fixtures"


def audit(show, out):
    return subprocess.run(["node", "scenes/render.mjs", str(show), "audit", str(out)], cwd=ROOT, capture_output=True, text=True)


@pytest.mark.parametrize("shape", ["wide", "tall"])
def test_every_scene_type_draws_without_text_problems(shape, tmp_path):
    result = audit(FIXTURES / f"demo-{shape}.json", tmp_path)
    assert result.returncode == 0, result.stderr
    drawn = {p.stem.split("-", 1)[1] for p in tmp_path.glob("sc*.jpg")}
    allowed = json.loads((ROOT / "schemas/storyboard.schema.json").read_text())
    assert drawn == set(allowed["properties"]["scenes"]["items"]["properties"]["type"]["enum"])


def test_overlapping_labels_are_caught(tmp_path):
    show = json.loads((FIXTURES / "demo-wide.json").read_text())
    scene = next(s for s in show["scenes"] if s["type"] == "cutaway")
    scene["data"]["items"] += [{"kind": "label", "x": 500, "y": 500, "text": t} for t in ("First label", "Second label")]
    show["scenes"] = [scene]
    show["images"] = {}
    path = tmp_path / "show.json"
    path.write_text(json.dumps(show))
    result = audit(path, tmp_path / "out")
    assert result.returncode == 1
    assert "overlap" in result.stderr


def test_a_thumbnail_photo_must_be_a_listed_image(tmp_path):
    episode = tmp_path / "001-example-footbridge"
    shutil.copytree(FIXTURES / "001-example-footbridge", episode)
    metadata = json.loads((episode / "metadata.json").read_text())
    metadata["thumbnail_photo"] = {"asset": "a99", "marks": [{"kind": "circle", "x": 0.5, "y": 0.5, "rx": 0.2, "ry": 0.2}]}
    (episode / "metadata.json").write_text(json.dumps(metadata))
    assert "metadata.json: thumbnail_photo must name an image in assets.json" in check_episode(episode)
    metadata["thumbnail_photo"]["marks"] = []
    (episode / "metadata.json").write_text(json.dumps(metadata))
    assert any("thumbnail_photo.marks" in problem for problem in check_episode(episode))

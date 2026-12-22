import json
import subprocess
from pathlib import Path

import pytest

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

import json
import shutil
from pathlib import Path

import pytest

from channel.__main__ import main
from channel.checks import SCHEMAS, check_episode, content_hash

SAMPLE = Path(__file__).parent / "fixtures" / "001-example-footbridge"


@pytest.fixture
def episode(tmp_path):
    return Path(shutil.copytree(SAMPLE, tmp_path / SAMPLE.name))


def edit(folder, name, change):
    path = folder / f"{name}.json"
    data = json.loads(path.read_text())
    change(data)
    path.write_text(json.dumps(data))


def write(folder, name, data):
    (folder / f"{name}.json").write_text(json.dumps(data))


def add_review(folder, stage, **failed):
    schema = json.loads((SCHEMAS / f"review-{stage}.schema.json").read_text())
    gates = {g: {"pass": True, "reason": "Checked."} for g in schema["properties"]["gates"]["required"]}
    for gate, reason in failed.items():
        gates[gate] = {"pass": False, "reason": reason}
    write(folder, f"review-{stage}", {
        "stage": stage, "attempt": 1, "reviewed_at": "2026-01-06T09:00:00Z",
        "content_hash": content_hash(folder, stage), "gates": gates,
    })


def add_qc(folder, **long_changes):
    def video(seconds):
        return {"sha256": "0" * 64, "duration_seconds": seconds, "loudness_lufs": -14,
                "longest_silence_seconds": 0.8, "black_or_frozen_seconds": 0, "transcript_match": 0.99}
    write(folder, "qc", {"long": video(660) | long_changes, "shorts": [video(40)] * 3})


def status(folder):
    return json.loads((folder / "state.json").read_text())["status"]


def test_sample_is_valid(episode):
    assert check_episode(episode) == []


@pytest.mark.parametrize("name, change, message", [
    ("script", lambda d: d["lines"][0].update(claim_ids=[]), "l1: fact lines must cite"),
    ("script", lambda d: d["lines"][4].update(claim_ids=[]), "l5: analysis lines must cite"),
    ("script", lambda d: d["lines"][0].update(claim_ids=["c99"]), "unknown id c99"),
    ("script", lambda d: d["lines"][1].update(id="l1"), "id l1 is used 2 times"),
    ("script", lambda d: d["shorts"].pop(), "$.shorts"),
    ("claims", lambda d: d["claims"][0].update(source_id="src9"), "unknown id src9"),
    ("claims", lambda d: d["claims"][0].pop("page"), "'page' is a required property"),
    ("storyboard", lambda d: d["scenes"].pop(), "script line l5 has no scene"),
    ("storyboard", lambda d: d["scenes"][1].update(asset_ids=[]), "must name an asset"),
    ("storyboard", lambda d: d["scenes"].reverse(), "once each, in order"),
    ("storyboard", lambda d: d["scenes"][0]["data"].update(sub_at="l2:girder"), "that word is not in the line"),
    ("storyboard", lambda d: d["scenes"][0]["data"].update(sub_at="l5"), "not one of this scene's lines"),
    ("assets", lambda d: d["assets"].clear(), "unknown id a1"),
    ("assets", lambda d: d["assets"][0].update(licence="found online"), "found online"),
    ("assets", lambda d: d["assets"][0].update(third_party_rights_checked=False), "third_party_rights_checked"),
    ("metadata", lambda d: d.update(title="x" * 101), "too long"),
    ("metadata", lambda d: d.update(description="No notice."), "narration_notice"),
    ("topic", lambda d: d.update(event_date="last spring"), "is not a 'date'"),
    ("state", lambda d: d.update(episode="002-other"), "but the folder is"),
    ("state", lambda d: d.update(status="live"), "history ends at drafted"),
])
def test_broken_episode_is_rejected(episode, name, change, message):
    edit(episode, name, change)
    assert any(message in error for error in check_episode(episode)), check_episode(episode)


def test_missing_and_malformed_files_are_named(episode):
    (episode / "claims.json").unlink()
    (episode / "script.json").write_text("{")
    errors = check_episode(episode)
    assert "claims.json: file is missing" in errors
    assert any(e.startswith("script.json: not valid JSON") for e in errors)


def test_history_cannot_jump_a_gate(episode):
    def jump(state):
        state["status"] = "rendered"
        state["history"].append({"status": "rendered", "at": "2026-01-07T09:00:00Z"})
    edit(episode, "state", jump)
    assert any("skips or repeats a step" in e for e in check_episode(episode))


def test_full_run_reaches_live(episode):
    add_review(episode, "script")
    assert main(["advance", str(episode)]) == 0
    add_qc(episode)
    assert main(["advance", str(episode)]) == 0
    add_review(episode, "video")
    assert main(["advance", str(episode)]) == 0
    slot = {"youtube_id": "abc", "publish_at": "2026-01-10T17:00:00Z"}
    write(episode, "published", {"long": slot, "shorts": [slot] * 3})
    assert main(["advance", str(episode)]) == 0
    assert main(["advance", str(episode)]) == 0
    assert status(episode) == "live"
    assert check_episode(episode) == []
    assert main(["advance", str(episode)]) == 1


def test_no_advance_without_review(episode, capsys):
    assert main(["advance", str(episode)]) == 1
    assert "review-script.json: file is missing" in capsys.readouterr().err
    assert status(episode) == "drafted"


def test_failed_gate_blocks_advance(episode, capsys):
    add_review(episode, "script", facts="Page 5 says nine years.")
    assert main(["advance", str(episode)]) == 1
    assert "gate facts failed: Page 5 says nine years." in capsys.readouterr().err


def test_edit_after_review_voids_it(episode, capsys):
    add_review(episode, "script")
    edit(episode, "script", lambda d: d["lines"][0].update(text="Changed later."))
    assert main(["advance", str(episode)]) == 1
    assert "changed after this review" in capsys.readouterr().err


@pytest.mark.parametrize("fault", [
    {"duration_seconds": 420}, {"loudness_lufs": -20}, {"longest_silence_seconds": 3},
    {"black_or_frozen_seconds": 2}, {"transcript_match": 0.9},
])
def test_bad_measurements_block_render(episode, fault):
    add_review(episode, "script")
    assert main(["advance", str(episode)]) == 0
    add_qc(episode, **fault)
    assert main(["advance", str(episode)]) == 1
    assert status(episode) == "script_passed"


def test_skip_works_on_a_broken_episode(episode):
    (episode / "script.json").unlink()
    assert main(["skip", str(episode), "--reason", "Failed the facts gate twice."]) == 0
    assert status(episode) == "skipped"
    assert check_episode(episode) == []


def test_new_episode_starts_as_a_draft(episode):
    (episode / "state.json").unlink()
    assert main(["advance", str(episode)]) == 0
    assert status(episode) == "drafted"
    assert main(["advance", str(episode)]) == 1  # Without a review it goes no further.


def test_broken_new_episode_does_not_start(episode):
    (episode / "state.json").unlink()
    (episode / "claims.json").unlink()
    assert main(["advance", str(episode)]) == 1
    assert not (episode / "state.json").exists()

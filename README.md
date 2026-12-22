# Load Path

Pipeline for Load Path, a YouTube channel that explains engineering failures from official investigation reports: one long video a week and three Shorts made from it.

## Episode files

Each episode lives in `episodes/<number>-<slug>/`. Formats are in `schemas/`, and `tests/fixtures/001-example-footbridge/` is a small invented example.

| Status | Files that must exist and pass |
| --- | --- |
| `drafted` | `topic`, `claims`, `script`, `storyboard`, `assets`, `metadata` |
| `script_passed` | plus `review-script`, every gate passed |
| `rendered` | plus `qc`, measurements within limits |
| `video_passed` | plus `review-video`, every gate passed |
| `scheduled` | plus `published`, with publish times |
| `live` | no new file |
| `skipped` | abandoned, with a reason |

A review stores a fingerprint of what it read. Any later edit to those files voids the review.

## How a video is made

`python -m channel produce` turns an episode folder into finished files in `build/`:

1. The narrator (Kokoro) speaks each script line. Speech recognition then listens back, which times every word and catches misread ones.
2. Scenes are drawn as SVG in a browser and timed to the words. See `docs/scenes.md`. The run stops if text is cut off or overlaps.
3. Frames are encoded, mixed with a generated background chord at -14 LUFS, and measured into `qc.json`.

The Produce workflow does the same on GitHub and keeps the files for five days. Nothing here uploads to YouTube yet.

Agent instructions are in `.claude/skills/`: `editor`, `critic`, `analyst` and `watchdog`.

## Commands

```
pip install -e ".[dev,media]" && npm ci
python -m channel produce episodes/001-genesis-upside-down-switch --stills  # draw only
python -m channel check                      # every episode
python -m channel check episodes/001-example # one episode
python -m channel advance episodes/001-example
python -m channel hash episodes/001-example script
python -m channel skip episodes/001-example --reason "..."
pytest
```

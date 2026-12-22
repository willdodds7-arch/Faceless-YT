# Faceless YT

Pipeline for a YouTube channel that explains engineering failures from official investigation reports: one long video a week and three Shorts made from it.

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

## Commands

```
pip install -e ".[dev]"
python -m channel check                      # every episode
python -m channel check episodes/001-example # one episode
python -m channel advance episodes/001-example
python -m channel hash episodes/001-example script
python -m channel skip episodes/001-example --reason "..."
pytest
```

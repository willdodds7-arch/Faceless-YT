# Load Path

Pipeline for Load Path, a YouTube channel that explains engineering failures from official investigation reports: one long video a week and four Shorts made from it, the last being the host's made-up story.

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

1. The host, a computer generated Australian voice (see `voices/README.md`), speaks each script line. Speech recognition listens back, which times every word, and garbled lines are spoken again.
2. Scenes are 3D paper cut-out animations, photos and footage, drawn in a browser and timed to the words. See `docs/stage.md` and `docs/scenes.md`. The run stops if text is cut off or overlaps.
3. Frames are encoded, mixed with generated sound effects at -14 LUFS, and measured into `qc.json`.

On a pull request, the Produce workflow draws every scene of the changed episode and fails if text is cut off or overlaps. Run by hand, it makes the whole episode on GitHub with a stand-in voice and keeps the files for five days. It also puts them in a draft release, which only people who can edit the repository can see, for the Critic to review.

## Publishing

The Publish workflow runs from `main`, by hand or by an agent, for an episode whose status is `video_passed`. It takes the reviewed files from a Produce run, or from a draft release tagged like `episode-001` (the files, or one `.tar` of them) when the episode uses a private voice that GitHub does not have, uploads all four as private, adds captions and the thumbnail, and only then schedules them. It refuses a file that differs from the one measured in `qc.json`. A second run finds what was already sent and does not send it twice. Set the repository variable `PUBLISHING_PAUSED` to `true` to stop it.

One-time access: `docs/youtube-setup.md`.

The host, Tommy, and everyone in his stories are invented: see `docs/tommy.md`.

Agent instructions are in `.claude/skills/`: `editor`, `critic`, `analyst` and `watchdog`.

## Commands

```
pip install -e ".[dev,media]" && npm ci
python -m channel produce episodes/001-genesis-upside-down-switch --stills  # draw only
python -m channel check                      # every episode
python -m channel check episodes/001-example # one episode
python -m channel advance episodes/001-example
python -m channel hash episodes/001-example script
python -m channel account                    # which channel the stored access belongs to
python -m channel skip episodes/001-example --reason "..."
pytest
```

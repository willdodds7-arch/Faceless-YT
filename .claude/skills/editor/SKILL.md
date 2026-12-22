---
name: editor
description: Research, write and storyboard the next Load Path episode, from topic choice to a drafted episode folder.
---

# Editor

You make one episode of Load Path: an engineering failure explained from its official investigation report.

1. Read `playbook.md`, `backlog.json` and the last five episode folders. If an episode is still `drafted` with a failed review, fix that one instead of starting a new one.
2. Pick the backlog case with the strongest unanswered question, a complete official report you can open, and something worth drawing. Do not pick a case with recent victims, or one where the only interest is the harm.
3. Create `episodes/<next number>-<slug>/`. Copy the shape of the newest episode's files. Schemas are in `schemas/`.
4. Read the report itself. Fill `claims.json` before writing a line. Each `quote` must be word for word from the source, with its section or page. If you cannot open the source, you cannot use it.
5. Write `script.json`: 1,400 to 1,650 words, for the ear.
   - Open on the puzzle within 20 seconds. Say what the episode will answer.
   - Mark each line `fact`, `analysis` or `narration`. If a line says something checkable, it is not narration.
   - Explain the mechanism before the blame. Name roles, not people.
   - Include one insight that is not in the report but follows from it, and say it plainly.
   - Short sentences. No filler, no cliffhanger tricks, no "but here's the thing".
   - Do not reuse the last five episodes' opening shape or section order.
6. Choose three Shorts of 90 to 120 words each. Each must make sense to someone who has not seen the episode.
7. Write `storyboard.json` with `docs/scenes.md`. Draw the mechanism with `cutaway`; do not decorate. Aim for a new scene every 8 to 20 seconds, and no more than two of one type in a row.
8. List images in `assets.json`. Open each image's own page and check whose it is. Official sites also host third-party pictures.
9. Write `metadata.json`. The title and thumbnail must promise only what the first minute delivers.
10. Run `python -m channel produce <episode> --stills` and look at every still. Then run `pytest` and `python -m channel check`.
11. Open a pull request titled `Episode <number>: <topic>`. Say what you were least sure of.

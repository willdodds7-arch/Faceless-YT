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
5. Write `script.json`: 1,900 to 2,400 words, for the ear.
   - Open on the puzzle within 20 seconds. Say what the episode will answer.
   - Mark each line `fact`, `analysis`, `narration` or `story`. If a line says something checkable, it is not narration.
   - Explain the mechanism before the blame. Name roles, not people.
   - Include one insight that is not in the report but follows from it, and say it plainly.
   - The host is Tommy, an invented Australian who has made a mess of most things and is fairly calm about it. Read `docs/tommy.md` and stay in character.
   - Put his stories in `story` lines and nowhere else. They cite no claims, and nothing about the real case may appear in them. About a fifth to a quarter of the words, with one long tangent, two short ones, and one-liners between.
   - Every tangent must land back on the engineering: it is the same mistake, made by an idiot. If it does not help someone understand the fault, cut it.
   - Tommy is the butt of the joke. Laugh at paperwork, plans and processes too, but never at a real person, a victim or an injury. Where someone was hurt, tell those parts straight, with no jokes near them.
   - Short sentences. No filler, no cliffhanger tricks, no "but here's the thing".
   - Do not reuse the last five episodes' opening shape or section order.
6. Choose four Shorts of 90 to 120 words each. Three explain the case. The fourth, `s4`, is the long tangent on its own: `story` lines only, starting on the oddest one. Each must make sense to someone who has not seen the episode.
7. Write `storyboard.json` with `docs/stage.md`: `stage` scenes, directed shot by shot, with real photographs and footage wherever they exist and sparse sound effects. `docs/scenes.md` has the older flat types, for a map, a chart or a timeline. Aim for a new scene every 5 to 15 seconds and a new shot every 2 to 5. Metadata needs one `cutaway` scene to name; give it a `set`.
8. Find lots of real photos and footage and list them in `assets.json`: enough for one about every 10 seconds, both of the case and of the everyday things the host mentions. `docs/stage.md` has the rules under Pictures. Open each item's own page and check whose it is: official sites also host third-party pictures. Use sources the environment already allows, such as images.nasa.gov, Wikimedia Commons, the Library of Congress, the National Archives, NTSB, NIST, USGS and the other official sites the reports come from. If a site is blocked, use a different picture. Do not ask the owner to allow a site for one picture. Credit each item in the description.
9. Write `metadata.json`. The title and thumbnail must promise only what the first minute delivers. Give `thumbnail_photo` a real picture of the subject from `assets.json`, with a red circle or arrow on the part that matters and nobody recognisable in the crop. Copy the voice credit from the newest episode.
10. Run `python -m channel advance <episode>` to start it as `drafted`. Run `python -m channel produce <episode> --stills` and look at every still. Then run `pytest` and `python -m channel check`.
11. Open a pull request titled `Episode <number>: <topic>`. Say what you were least sure of.

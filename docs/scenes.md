# Scene reference

Each storyboard scene has a `type` and `data`. `heading` (top left) and `source` (bottom left) work on every type in the long video. In Shorts the Short's title replaces the heading.

## Timing

Anything with an `at` appears at that moment. It can be:

- `"l12"`: when line 12 starts
- `"l12:centrifuge"`: when that word is spoken in line 12 (lower case, no punctuation)
- `1.5`: seconds after the scene starts

## Types

| Type | Data |
| --- | --- |
| `stage` | The 3D stage, which is the house style: see `docs/stage.md` |
| `statement` | `text`, optional `sub`, `sub_at`, `size`, `tone` |
| `timeline` | `events`: `pos` (number), `date`, `label`, `tone`, `at`. `even: true` ignores scale |
| `map` | `region` (`us` or `world`), `bounds` [west, south, east, north], `points`: `lonlat`, `label`, `at`; optional `route`: `points`, `at`, `dur`, `icon` (a prop that travels along it) |
| `cutaway` | `items` (below) on a 1000 x 1000 board, `notes`: `text`, `at`, `big`, `tone`. The thumbnail uses one of these |
| `sketch` | `items` on a 1400 x 800 stage beside the host, or on the whole 1920 x 1080 frame with `full: true`; `backdrop`, `shake_at` |
| `comparison` | `left` and `right`: `title`, `caption`, `tone`, `at`, and either `items` or `value` |
| `chart` | `bars`: `label`, `value`, `display`, `tone`, `at`; optional `max` |
| `document` | `quote` (word for word), `label`, optional `highlight` (part of the quote), `highlight_at` |
| `archive_image` | `shots`: `asset`, `at`, `caption`, optional `focus` [x, y] from 0 to 1, `push`, `crop`. A video asset also takes `from` and `dur` in seconds, and plays on the old television |

Any type can have a `tall` object, whose fields replace the wide ones in Shorts.

Backdrops: `paper`, `kraft`, `desk`, `space`, `dusk` (the edge of space), `evening`, `sky`, `desert`.

Tones: `ink`, `muted`, `blue` (as intended), `alert` (the fault), `gold`, `white`. Fills add `sheet`, `steel`, `line`.

## The host

Tommy stands beside every scene and moves his mouth with the voice. `host: false` hides him. `host: {"do": [{"at", "gesture", "brows", "eyes"}]}` directs him: `point`, `pointUp`, `akimbo`, `shrug`, `think`, `thumbsUp`, `facepalm`, `wave`, `cheer`, `clap`, `dua` (hands out).

## Drawing items

`rect` (x, y, w, h, r), `circle` (x, y, r), `line` (x1, y1, x2, y2), `path` (d), `arrow` (x1, y1, x2, y2, head), `spring` (x1, y1, x2, y2, turns, coil, squeeze), `label` (x, y, text, w, size; `lx`, `ly`, `tx`, `ty` draw a pointer), `note` (a taped scrap of paper: x, y, text, size, rot), `stamp` (x, y, text, size), `photo` (asset, x, y, w, caption), `clip` (footage on the television: asset, from, dur, x, y, w, caption), and `prop` (name, x, y, s, rot, and its own options).

Props and the people in Tommy's stories are drawn in `scenes/props.js`, `scenes/props-2.js` and `scenes/props-3.js`, where each has a comment on its options. Add new ones there.

All take `tone`, `fill`, `width`, `dashed`, `at`, `until`, `bob`, `spin`, and `move`: a list of `{at, dx, dy, rotate, dur or to_at, ease}` around `pivot`.

Stamps and crashes get a sound effect at the same moment (`channel/sound.py`). There is no music.

Preview with `python -m channel produce episodes/<episode> --stills`. It stops if text is cut off or overlaps, and leaves a still of every scene in `build/`.

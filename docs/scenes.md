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
| `statement` | `text`, optional `sub`, `sub_at`, `size`, `tone` |
| `timeline` | `events`: `pos` (number), `date`, `label`, `tone`, `at`. `even: true` ignores scale |
| `map` | `region` (`us` or `world`), `bounds` [west, south, east, north], `points`: `lonlat`, `label`, `at`; optional `route`: `points`, `at`, `dur` |
| `cutaway` | `items` (below) on a 1000 x 1000 board, `notes`: `text`, `at`, `big`, `tone` |
| `comparison` | `left` and `right`: `title`, `caption`, `tone`, `at`, and either `items` or `value` |
| `chart` | `bars`: `label`, `value`, `display`, `tone`, `at`; optional `max` |
| `document` | `quote` (word for word), `label`, optional `highlight` (part of the quote), `highlight_at` |
| `archive_image` | one asset id, `caption`, optional `focus` [x, y] from 0 to 1, `push` |

Tones: `ink`, `muted`, `blue` (as intended), `alert` (the fault). Fills add `sheet`, `steel`, `line`, `film`.

## Drawing items

`rect` (x, y, w, h, r), `circle` (x, y, r), `line` (x1, y1, x2, y2), `path` (d), `arrow` (x1, y1, x2, y2, head), `spring` (x1, y1, x2, y2, turns, coil, squeeze), `label` (x, y, text, w, size; `lx`, `ly`, `tx`, `ty` draw a pointer).

All take `tone`, `fill`, `width`, `dashed`, `at`, `until`, and `move`: a list of `{at, dx, dy, rotate, dur}` around `pivot`.

Preview with `python -m channel produce episodes/<episode> --stills`. It stops if text is cut off or overlaps, and leaves a still of every scene in `build/`.

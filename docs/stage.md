# The 3D stage

A `stage` scene is a small paper theatre: solid sets and props, flat cut-out people, one light with shadows, and a camera. This is the house style from episode 2 on. `scenes/stage/` holds the code; episode 2's `storyboard.json` is the worked example.

Timing works as in `docs/scenes.md`: `at` and `until` take `"l12"`, `"l12:word"` or seconds after the scene starts. Most things also take `after`, a number of seconds to add. A cue finds the first time the line says that word, so pick a word it says only once.

```json
{"id": "sc7", "type": "stage", "line_ids": ["l9"], "asset_ids": [], "data": {
  "set": "lounge",
  "cam": [{"look": [0, 1.4, 1.7], "w": 2, "blur": 1}, {"at": "l9:tuesday", "look": [0, 1.9, -0.6], "w": 9.6}],
  "cast": [{"who": "host", "z": 1.7, "act": "phone", "held": "handset", "do": [{"at": "l9:tuesday", "act": "freeze"}]}],
  "items": [{"kind": "big", "text": "TUESDAY", "at": "l9:tuesday", "x": 960, "y": 200}],
  "sfx": [{"name": "trombone", "at": "l9:tuesday", "after": 0.5}]
}}
```

Leave out `set` and only the `items` are drawn, for photographs and footage that fill the frame. A `cutaway` that names a `set` is played on the stage as well.

## Space

Metres. `x` is right, `y` up, `z` towards the camera. People are 1.72 tall. The back wall is about 4 behind the middle.

## Sets

`cleanroom` (`clock` as text or `[{text, at}]`, `clock_x`, `clock_y`, `clock_tall: false` to leave it out of a Short, `hook`), `store`, `studio` (`color`), `desk` (look down on it: pitch 70 to 80), `yard` (`time` day, evening or night, `house_x`), `road` (`speed`), `lounge` (`gone_at`), `garage` (`gone`, `gone_at`, `mug`), `space` (`turn`). `light` changes `key`, `sky`, `ground`, `fill`, `power` and `from`. 

From episode 3, in `sets-2.js`: `deep` (open space, stars all round), `mars` (low over the planet), `nav` (the navigators' room), `tent` (a wedding) and `carseat` (three across the front of a car, seen through the windscreen, with `sea` left or right). To cut to a sheet or a screen on its own, put it where the set does not reach, such as `y` 22 in `deep` and `mars`, or `y` 5.2 in `nav`, and point a shot at it.

From episode 6, in `sets-3.js`: `sky` (in the air off an island; `island` is its x, or false; `rough` puts white caps on the sea), `runway` (`speed`) and `hall` (a stage with a curtain; `sign` is left out of Shorts, where the title sits). `nav` also takes `chart: "island"`, which swaps the wall map of planets for an island. New `card` drawings: `windmap` and `camview`. `models-6.js` holds the plane `helios` (`bend` 0.25 is calm, 0.75 is the nine metre line; `flaps`, `twist`, `peel`), `sandwich`, `breeze`, `dial`, `chopper` and a few props; each says what it takes in a comment. A cue such as `l34:time` means the first "time" in the line, so check that a later one is not meant.

From episode 5, in `sets-3.js`: `workshop` (a big hall with yellow lines on the floor, `beam: false` leaves out the crane).

From episode 4, in `sets-3.js`: `lab` (a dim test room, `lamp: false` for no pool of light), `kitchen` (Tommy's, at night unless `day: true`, or `night_until` a cue) and `bath` (a hotel bathroom). A sheet can be shown alone at `y` 6.4 in `lab`.

Add new places to `sets-3.js`.

## Camera

`cam` is a list of shots, each a hard cut from its `at`: `look` [x, y, z], `w` (metres across the picture there), `yaw`, `pitch`, `roll`, `blur` (soft background), `to` (where the shot has drifted by its end), `blend` (seconds to move from the shot before, instead of cutting). In Shorts `w` is multiplied by `tw` (0.62 unless given) and a shot's `tall` fields replace the wide ones. `shake`: `[{at, amp, decay}]`. `punch`: `[{at, by, dur}]`.

## Cast

`who` is a name in `CAST` (`scenes/props.js`). `act` is the first pose and `do` the later ones: `[{at, act, with, held, x, z, y, speed}]`. A new `x` or `z` makes them walk there. `with` changes parts of a pose. The poses are in `ACTS` (`puppet.js`) and the things they can hold in `HELD`. Only Tommy speaks, and his mouth follows the narration.

## Props

`name` picks a model from `models.js`, `models-2.js`, `models-3.js`, `models-4.js` or `models-5.js`, where each has a comment on its options. In Shorts a `tall` part replaces the fields it names. All take `x`, `y`, `z`, `rx`, `ry`, `rz` (degrees), `s`, `at`, `until`, `pop: false` (no bounce on arrival), `bob`, and `keys`: `[{at, after, dur, ease, <any option>: value}]`, which change over time. `card` shows a real photograph with `asset`, or a sheet from `CARDS` with `draw`: `list`, `quote`, `form`, `week`, `words`, `trend`, `route`, `email`, `signal`, `stripes` (what a mirror tester shows), `blurry` (a wedding photo), `starpair` (one star before and after the repair).

## Items, laid over the top

`photo_full` and `photo_fit` (for tall pictures): `asset`, `focus`, `zoom`, `to_zoom`, `crop`, `marks` (circle, arrow, text, placed as shares of the picture). `snap`: a print dropped on top of the stage while the scene carries on, with `asset`, `x`, `y`, `w`, `rot`, `crop` and `text` (a handwritten caption). `clip_full`: `asset`, `from`, `dur`, `crop`. Also `big`, `chip`, `callout` (`pin` ties it to a place on the stage), `bubble3`, `readout` (a live number from a prop), `bars` (`numbers: false` hides the values), `timecard`, `circle`, `spot`, `rays`, `speed`, `flash`, `shade`, `mono`, and everything in `docs/scenes.md`. Positions are on a 1920 x 1080 frame; `tall` replaces them in Shorts. Credits are added by themselves.

## Sound

There is no music. `sfx` plays an effect made in `channel/sound.py`: `clang`, `trombone`, `crickets`, `boing`, `scratch`, `boom`, `stamp`, `kaching`, `ding`, `sparkle`, `buzzer`, `pop`, `whoosh`, `slide`, `shutter`, `flush`, `creak`, `choir`, `crash`. Keep them sparse, about two or three a minute, each on a joke or a fact that should land. Never use a famous meme clip: it belongs to somebody.

## Directing

- A new shot every 2 to 5 seconds, cut on the word it illustrates.
- Go from wide to close as a point lands. Move the camera a little in every shot.
- Show what is being said. Use Tommy for opinions and jokes, not to stand beside an explanation.
- Use lots and lots of real pictures. See below.
- Let the picture tell the joke a beat before or after the words.
- Keep words on screen to a few at a time.

## Pictures

This is a standing rule for every episode: a real photograph or piece of footage about every 10 seconds, on the jokes as well as the engineering, and never more than about 25 seconds without one. Episode 2 has over 80 in ten minutes.

- Look for two kinds. Pictures of the case itself: the machine, its sister, the place, the report's own figures. And pictures of whatever the host happens to mention: a phone, a frying pan, a removal van, a row of mailboxes. The more ordinary the thing, the funnier the old photograph.
- Cut to it on the word it shows and hold it for 1 to 2.5 seconds, longer if there is something to find in it. `photo_full` for most, `photo_fit` for tall ones, `snap` when the scene behind should stay in view.
- Good free sources: images.nasa.gov, the figures in official reports, and the Library of Congress Farm Security Administration photographs (`https://www.loc.gov/collections/fsa-owi-black-and-white-negatives/?q=WORD&fo=json`), where most ordinary things turn up under a one-word search. Open each item's page and read its rights line before listing it.
- Label anything that is not the thing itself: "the sister satellite, 2005", "not the actual storage area".
- Crop out any face that could be recognised. Enlarge the people in full-size frames to check, at the start and the end of the move, because small stills hide them. Never make a joke of the people in an old photograph. Joke about the objects.
- Watch a clip through at the seconds you use, not just its first frame. A film about one spacecraft may cut to another.
- Do not leave the stage bare for less than half a second between two pictures, or between a picture and a cut. It looks like a flash. End the picture on the cut, or start the next one on it.
- Look at a still from the middle of every line, not only its first second, and ask whether the thing being talked about is in the picture. Episode 5 first went to review with a tarp nobody could see, because the only clue was a story about a tarp.
- Check every picture on a still, in the Shorts as well. A tall frame cuts away most of a wide picture, so give it its own `focus`, `crop` or `kind` under `tall`.

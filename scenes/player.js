// window.load(show) prepares the video; await window.seek(t) draws the frame at time t; window.audit() reports text problems.
let show, stage, scenes = [];
const FORMATS = { wide: [1920, 1080], tall: [1080, 1920] };
const GESTURES = ["point", "akimbo", "shrug", "point", "think", "pointUp", "akimbo"];

// A cutaway can be played on the 3D stage too, by naming a set.
const onStage = (scene) => scene.type === "stage" || !!scene.data.set;

function place(scene) {
  const tall = show.format === "tall", d = scene.data;
  if (tall) return { x: 60, y: 350, w: 960, h: 640 }; // The host stands below, clear of the title and the captions.
  if (d.host === false) return d.heading ? { x: 110, y: 170, w: 1700, h: 810 } : { x: 110, y: 90, w: 1700, h: 890 };
  return d.heading ? { x: 500, y: 180, w: 1340, h: 810 } : { x: 500, y: 100, w: 1340, h: 890 };
}

function build(scene, index) {
  const data = show.format === "tall" ? { ...scene.data, ...scene.data.tall } : scene.data;
  const s = {
    ctx: stage, show, tall: show.format === "tall", id: scene.id, start: scene.start, end: scene.end, labels: show.format === "tall" ? 1.25 : 1, memo: {}, t: 0,
    time: (ref) => {
      if (ref === undefined || ref === null) return scene.start;
      if (typeof ref === "number") return scene.start + ref;
      const [id, word] = ref.split(":"), cue = show.cues[id];
      if (!cue) throw new Error(`scene ${scene.id}: unknown cue ${ref}`);
      if (!word) return cue.start;
      const bare = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, ""), hit = cue.words.find((w) => bare(w.word) === bare(word));
      if (!hit) throw new Error(`scene ${scene.id}: "${word}" is not in line ${id}`);
      return hit.start;
    },
  };
  s.scene = scene;
  return { ...scene, data, index, s, box: place(scene) };
}

// Pictures load when a scene first needs them, and clips are dropped again afterwards.
const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
function* refs(value) {
  if (Array.isArray(value)) for (const v of value) yield* refs(v);
  else if (value && typeof value === "object") { if (value.asset) yield value; for (const v of Object.values(value)) yield* refs(v); }
}
async function ready(scene) {
  if (scene.loaded) return;
  const uses = [...refs(scene.data)], images = new Set([...uses.filter((u) => !u.key).map((u) => u.asset), ...scene.asset_ids.filter((a) => show.images[a]?.src)]), reels = new Set(uses.filter((u) => u.key).map((u) => u.key));
  for (const other of scenes) if (other.loaded) other.loaded = false;
  for (const [key, reel] of Object.entries(show.clips || {})) if (!reels.has(key)) reel.frames = null;
  await Promise.all([...images].map(async (a) => { show.images[a].img ??= await load(show.images[a].src); }));
  await Promise.all([...reels].map(async (key) => { const r = show.clips[key]; r.frames ??= await Promise.all(r.srcs.map(load)); }));
  scene.loaded = true;
}

window.load = async (data) => {
  show = data;
  [G.W, G.H] = FORMATS[show.format];
  const canvas = document.body.appendChild(document.createElement("canvas"));
  [canvas.width, canvas.height] = [G.W, G.H];
  stage = canvas.getContext("2d", { willReadFrequently: true });
  await Promise.all([[BIG, "Bungee-Regular", "400"], [HAND, "PatrickHand-Regular", "400"], [NOTE, "Caveat-Bold", "700"], [TYPE, "Inter-700", "700"]].map(async ([name, file, weight]) => { const f = new FontFace(name, `url(engine/fonts/${file}.ttf)`, { weight }); document.fonts.add(f); await f.load(); }));
  G.initTextures();
  scenes = (show.scenes || []).map(build);
  if (scenes.some(onStage)) await startStage();
};

// How loud the voice is, the word being said, and the shape the mouth makes for it.
function speechAt(s, t) {
  const level = (show.mouth || [])[Math.floor(t * 30)] || 0, line = Object.values(show.cues).find((c) => t >= c.start - 0.05 && t < c.end + 0.1), words = line?.words || [];
  s.word = words.findLast((w) => t >= w.start) || null; s.line = line;
  return { level, shape: speech(words, t, level) };
}
const mouthAt = (t) => { const o = (show.mouth || [])[Math.floor(t * 30)] || 0; return { open: Math.min(1, o * 1.1), wide: 0.4 + 0.3 * U.noise1(t * 7, 3), talking: o > 0.12 }; };

// The host presents every scene. `host: {do: [{at, gesture, eyes, brows, look}], x, y, s}`, or `host: false` for the whole frame.
function host(scene) {
  const { s, data } = scene, { ctx, t, tall } = s;
  if (data.host === false && !tall) return;
  const h = data.host || {}, acts = h.do || scene.line_ids.map((id, i) => ({ at: id, gesture: GESTURES[(seedOf(scene.id) + i) % GESTURES.length], rest: 2.4 }));
  let act = {};
  for (const a of acts) if (t >= s.time(a.at) - 0.05 || a === acts[0]) act = { ...a, since: s.time(a.at) };
  const m = mouthAt(t), blink = U.noise1(t * 1.3, 8) > 0.62, gesture = act.rest && t > act.since + act.rest ? undefined : act.gesture;
  const spot = tall ? { x: 540, y: 2060, s: 1.65 } : { x: h.x ?? 270, y: h.y ?? 1090, s: h.s ?? 1.25 };
  Ch.person(ctx, {
    ...spot, y: spot.y - 5 * Math.abs(Math.sin(t * 5)) * (m.talking ? 1 : 0), pose: "stand", style: HOST, mouth: m, gesture, headRot: 0.05 * U.noise1(t * 2.2, 5),
    eyes: blink ? "closed" : act.eyes || (gesture === "facepalm" ? "closed" : "normal"), brows: act.brows || "up", look: act.look ?? (gesture === "point" ? 0.8 : gesture === "think" ? 0.5 : 0), lookY: act.lookY || 0,
  });
}

// Shorts carry burned-in captions: a few words at a time, the spoken one highlighted.
function captions(t, y = 1110) {
  const line = Object.values(show.cues).find((c) => c.end > c.start && t >= c.start - 0.05 && t < c.end + 0.3);
  if (!line) return;
  const groups = [];
  for (const w of line.words) { const last = groups.at(-1); if (!last || last.length >= 4 || /[.,;:?!]$/.test(last.at(-1).word)) groups.push([w]); else last.push(w); }
  // Do not leave the last word of a phrase on its own.
  for (let i = groups.length - 1; i > 0; i--) if (groups[i].length === 1 && !/[.,;:?!]$/.test(groups[i - 1].at(-1).word)) groups[i - 1].push(...groups.splice(i, 1)[0]);
  const group = groups.findLast((g) => t >= g[0].start - 0.05) || groups[0], now = group.findLastIndex((w) => t >= w.start - 0.03);
  const words = group.map((w) => w.word), wide = (n) => G.measure(stage, words.slice(0, n).join(" ") + (n && n < words.length ? " " : ""), size, TYPE, 700);
  let size = 82;
  while (wide(words.length) > 920) size--;
  const left = 540 - wide(words.length) / 2;
  words.forEach((w, i) => G.text(stage, w, left + wide(i), y, { size, fam: TYPE, weight: 700, color: i === now ? "#FFD84D" : "#fff", stroke: C.ink, strokeW: 18, boil: 0 }));
  note(stage, words.join(" "), left, y - size * 0.75, 1080 - left, y + size * 0.15);
}

function heading(scene) {
  const { s, data } = scene, { ctx, tall } = s;
  if (tall) { say(ctx, show.title, 540, 238, { size: 78, min: 44, width: 940, height: 190, fam: BIG, leading: 1.04, align: "center", valign: "middle", stroke: C.sheet, strokeW: 16 }); return; }
  if (data.heading) say(ctx, data.heading, 90, 50, { size: 66, min: 44, width: 1740, height: 100, fam: BIG, stroke: C.sheet, strokeW: 14 });
  if (data.source) say(ctx, /^Simplified/.test(data.source) ? data.source : `Source: ${data.source}`, 1860, 1022, { size: 27, min: 20, width: 1300, height: 40, fam: TYPE, align: "right", color: "#fff", stroke: "rgba(20,15,10,0.85)", strokeW: 7, boil: 0 });
}

function paint(scene, t) {
  const { s, data } = scene, ctx = stage;
  s.t = t;
  if (onStage(scene)) { s.mouth = speechAt(s, t); TYPES.stage(s, scene.box, data); heading(scene); return; }
  s.mouth = mouthAt(t);
  const backdrop = data.backdrop || (scene.type === "archive_image" ? "kraft" : scene.type === "document" ? "desk" : "paper");
  if (!BACKDROPS[backdrop]) throw new Error(`scene ${scene.id}: unknown backdrop ${backdrop}`);
  cached(ctx, `${backdrop}-${show.format}`, BACKDROPS[backdrop]);
  TYPES[scene.type](s, scene.box, data, scene.asset_ids);
  host(scene); heading(scene);
}

const WIPE = 0.34;
window.seek = async (t) => {
  const scene = scenes.findLast((c) => t >= c.start) || scenes[0], ctx = stage;
  await ready(scene);
  G.setTime(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  paint(scene, t);
  const u = (t - scene.start) / WIPE;
  if (scene !== scenes[0] && u < 1 && (!onStage(scene) || scene.data.enter === "sheet")) { // A sheet of paper is pulled away to show the new scene.
    const x = -G.W * 0.05 + G.W * 1.15 * ease.inOutQuad(clamp(u));
    G.poly(ctx, [[x, -40], [G.W * 1.3, -40], [G.W * 1.3, G.H + 40], [x + 70, G.H + 40]], { fill: C.gold, lw: 9, seed: 77, step: 60, hatch: { color: "rgba(150,90,20,0.2)", gap: 20 } });
  }
  if (show.format === "tall") captions(t, onStage(scene) ? 1420 : undefined);
  G.post(ctx, t, onStage(scene) ? { paper: 0, vignette: 0.2, grain: 0.03 } : { paper: 0.4, vignette: 0.22, grain: 0.04 });
  return scene.id;
};
window.frame = async (t) => { await window.seek(t); return stage.canvas.toDataURL("image/jpeg", 0.92).slice(23); };

// Text that leaves the frame or covers other visible text.
window.audit = async (t) => {
  ledger = [];
  const id = await window.seek(t), problems = [], boxes = ledger;
  ledger = null;
  boxes.forEach((b, i) => {
    if (b.left < 16 || b.right > G.W - 16 || b.y0 < 10 || b.y1 > G.H - 10) problems.push(`off the frame: "${b.label}"`);
    for (const o of boxes.slice(0, i)) if (o.label !== b.label && b.left < o.right - 2 && b.right > o.left + 2 && b.y0 < o.y1 - 2 && b.y1 > o.y0 + 2) problems.push(`overlap: "${b.label}" and "${o.label}"`);
  });
  return [...new Set(problems)].map((p) => `${id}: ${p}`);
};

// Where the drawings really put ink, found by drawing them small on a spare canvas.
function drawnBox(s, items) {
  const k = 0.2, pad = 1500, spare = new OffscreenCanvas((1920 + 2 * pad) * k, (1080 + 2 * pad) * k), ctx = spare.getContext("2d", { willReadFrequently: true });
  ctx.scale(k, k); ctx.translate(pad, pad); items.forEach((it, i) => drawItem({ ...s, ctx, memo: {} }, it, i));
  const { data, width, height } = ctx.getImageData(0, 0, spare.width, spare.height);
  let left = width, top = height, right = 0, bottom = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 40) { left = Math.min(left, x); right = Math.max(right, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1); }
  return { x: left / k - pad, y: top / k - pad, w: Math.max(1, right - left) / k, h: Math.max(1, bottom - top) / k };
}

// A still for the video's thumbnail: a few big words, one drawing from the storyboard, and the host despairing.
// `photo` puts a real picture there instead: { asset, crop, marks, src }, with each mark's numbers as shares of the picture.
window.thumbnail = async (words, items, photo) => {
  // The scene's own words would only fight the big ones, and end up behind the host.
  items = items?.filter((it) => !["stamp", "note", "label", "line", "arrow"].includes(it.kind));
  if (!photo && !items?.length) return "thumbnail_scene must name a cutaway scene with a drawing in it";
  await window.load({ format: "wide", cues: {}, scenes: [], images: photo ? { [photo.asset]: { img: await load(photo.src) } } : {} });
  G.setTime(1);
  const ctx = stage, s = { ctx, t: 1e6, show, labels: 1.2, memo: {}, time: () => 0 };
  ctx.fillStyle = "#F7C23C"; ctx.fillRect(0, 0, 1920, 1080);
  G.rays(ctx, 1180, 520, { n: 26, r0: 120, r1: 1900, color: "rgba(255,255,255,0.5)", lw: 60, seed: 3 });
  if (photo) photoStill(s, photo);
  else {
    const e = drawnBox(s, items), k = Math.min(620 / e.w, 860 / e.h);
    ctx.save(); ctx.translate(1230 - (e.x + e.w / 2) * k, 540 - (e.y + e.h / 2) * k); ctx.scale(k, k); items.forEach((it, i) => drawItem(s, it, i)); ctx.restore();
  }
  const at = photo ? { x: 1610, y: 1530, s: 2.0 } : { x: 1620, y: 1560, s: 2.4 }, width = photo ? 760 : 900, cut = G.makeCanvas(PUPPET.w * at.s, PUPPET.h * at.s), c = cut.getContext("2d"), pose = blend(blend(REST, {}, 0), { ...REST, ...ACTS.horror }, 1);
  c.scale(at.s, at.s); c.translate(-PUPPET.left, -PUPPET.top); drawPuppet(c, HOST, pose, { open: 0, wide: 0.5, round: 0, on: 0 }, 1, []);
  const x0 = at.x + PUPPET.left * at.s, y0 = at.y + PUPPET.top * at.s;
  ctx.save(); ctx.filter = "brightness(0) invert(1)"; for (let i = 0; i < 16; i++) ctx.drawImage(cut, x0 + 14 * Math.cos(i * 0.393), y0 + 14 * Math.sin(i * 0.393)); ctx.restore(); ctx.drawImage(cut, x0, y0);
  say(ctx, words, 60, 540, { size: 250, min: 110, width, height: 980, fam: BIG, leading: 1.0, valign: "middle", color: "#fff", stroke: C.ink, strokeW: 34, boil: 0 });
  G.post(ctx, 1, { vignette: 0.15 });
  return "";
};
// A big print of a real picture, with red circles and arrows on it.
function photoStill(s, photo) {
  const { ctx } = s, img = picture(s, photo), k = Math.min(1040 / img.width, 880 / img.height), w = img.width * k, h = img.height * k, b = 22;
  ctx.save(); ctx.translate(1850 - w / 2, 60 + h / 2); ctx.rotate(0.02);
  ctx.fillStyle = C.ink; ctx.fillRect(-w / 2 - b - 8, -h / 2 - b - 8, w + 2 * b + 16, h + 2 * b + 16);
  ctx.fillStyle = "#fff"; ctx.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.translate(-w / 2, -h / 2);
  // Each mark is drawn twice, white and then red, so that it stands out on any picture.
  for (const [color, extra] of [["#fff", 16], ["#E3170A", 0]]) for (const m of photo.marks) {
    if (m.kind === "circle") G.ellipse(ctx, m.x * w, m.y * h, m.rx * w, m.ry * h, { stroke: color, lw: 20 + extra, seed: 5 });
    else {
      const [x1, y1, x2, y2] = [m.x1 * w, m.y1 * h, m.x2 * w, m.y2 * h], a = Math.atan2(y2 - y1, x2 - x1), head = 92;
      ctx.strokeStyle = ctx.fillStyle = color; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = 34 + extra;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * head * 0.7, y2 - Math.sin(a) * head * 0.7); ctx.stroke();
      ctx.lineWidth = 6 + extra; ctx.beginPath(); ctx.moveTo(x2, y2);
      for (const o of [2.55, -2.55]) ctx.lineTo(x2 + Math.cos(a + o) * head, y2 + Math.sin(a + o) * head);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}

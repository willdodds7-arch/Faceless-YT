// Shared drawing kit on top of the animation engine: text that fits, things that pop in, and the drawing items.
const { U, G, Ch } = globalThis;
const C = {
  ink: "#2A2320", muted: "#6b5f54", paper: "#F1E8D6", sheet: "#FBF8F0", steel: "#CBD6D8", line: "#A9B4B0", film: "#F1E8D6",
  alert: "#C8321E", blue: "#3D7AB8", gold: "#F2B84B", green: "#5B8E5A", white: "#fff", red: "#C8452F", brown: "#8E5B3A", dark: "#3A3431",
};
const tone = (name, fallback = C.ink) => (name === "none" ? null : C[name] || (/^#/.test(name || "") ? name : fallback));
const BIG = "Bungee", HAND = "Patrick Hand", NOTE = "Caveat", TYPE = "Inter";
const weightOf = (fam) => (fam === NOTE || fam === TYPE ? 700 : 400);
const { clamp, lerp, ease, smooth } = U;
const soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
const seedOf = (value) => { let h = 7; for (const c of String(value)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };

// Every line of text drawn while auditing, with its box on screen.
let ledger = null;

function wrap(ctx, text, width, size, fam) {
  const lines = [];
  for (const part of String(text).split("\n")) {
    let line = "";
    for (const word of part.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && G.measure(ctx, next, size, fam, weightOf(fam)) > width) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

// Wraps, then shrinks until it fits. Below `min` the text stays too big, so the audit reports it.
const layouts = new Map();
function fit(ctx, content, { size = 48, min = 26, width = 800, height = Infinity, fam = HAND, leading = 1.16 } = {}) {
  const key = [content, size, min, width, height, fam, leading].join("|");
  if (!layouts.has(key)) {
    let lines, widest;
    for (;;) {
      lines = wrap(ctx, content, width, size, fam);
      widest = Math.max(...lines.map((l) => G.measure(ctx, l, size, fam, weightOf(fam))));
      if ((widest <= width && lines.length * size * leading <= height) || size <= min) break;
      size -= 1;
    }
    if (fam === BIG && lines.length > 1) { // Even out headline lines, so no word is left alone.
      let narrow = width;
      while (narrow > width * 0.5 && wrap(ctx, content, narrow - 10, size, fam).length === lines.length) narrow -= 10;
      lines = wrap(ctx, content, narrow, size, fam);
      widest = Math.max(...lines.map((l) => G.measure(ctx, l, size, fam, weightOf(fam))));
    }
    layouts.set(key, { size, lines, widest, height: lines.length * size * leading, leading });
  }
  return layouts.get(key);
}

function note(ctx, label, x0, y0, x1, y1) {
  if (!ledger || ctx.globalAlpha < 0.5) return;
  const m = ctx.getTransform(), at = (x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
  // A tilted line is measured along its middle, so the slope alone does not count as an overlap.
  const l = at(x0, (y0 + y1) / 2), r = at(x1, (y0 + y1) / 2), high = Math.abs(y1 - y0) * Math.hypot(m.c, m.d) * 0.3, mid = (l[1] + r[1]) / 2;
  ledger.push({ label, left: Math.min(l[0], r[0]), right: Math.max(l[0], r[0]), y0: mid - high, y1: mid + high });
}

function say(ctx, content, x, y, o = {}) {
  const { fam = HAND, color = C.ink, align = "left", valign = "top", stroke, strokeW } = o;
  const f = fit(ctx, content, o), step = f.size * f.leading;
  const top = valign === "middle" ? y - f.height / 2 : valign === "bottom" ? y - f.height : y;
  f.lines.forEach((l, i) => {
    const base = top + f.size * (fam === BIG ? 0.92 : 0.86) + i * step, w = G.measure(ctx, l, f.size, fam, weightOf(fam));
    const left = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    G.text(ctx, l, x, base, { size: f.size, fam, weight: weightOf(fam), color, align, stroke, strokeW, boil: o.boil ?? 0.5 });
    note(ctx, String(content).slice(0, 50), left, base - f.size * 0.75, left + w, base + f.size * 0.15);
  });
  return { ...f, top, bottom: top + f.height };
}

// Draw `fn` around (x, y) once `at` has passed, popping in, and out again at `until`.
function pop(s, at, x, y, fn, { until = null, from = 0.55, dur = 0.34 } = {}) {
  const { ctx, t } = s, u = clamp((t - at) / dur), gone = until === null ? 0 : clamp((t - until) / 0.22);
  if (t < at || gone >= 1) return;
  const k = lerp(from, 1, ease.outBack(u, 1.7)) * (1 - 0.3 * gone);
  ctx.save();
  ctx.globalAlpha *= clamp(u * 3) * (1 - gone);
  ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y);
  fn();
  ctx.restore();
}

function stamp(s, text, x, y, at, { size = 80, color = C.alert, rot = -0.06, until = null } = {}) {
  const { ctx, t } = s;
  if (t < at || (until !== null && t > until)) return;
  const k = lerp(2.3, 1, ease.outCubic(clamp((t - at) / 0.16))), w = G.measure(ctx, text, size, BIG, 400) + size * 0.8;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); ctx.globalAlpha *= clamp((t - at) / 0.08);
  G.rrect(ctx, -w / 2, -size * 0.75, w, size * 1.4, 14, { fill: "rgba(251,246,234,0.95)", stroke: color, lw: Math.max(5, size * 0.09), seed: 40 });
  say(ctx, text, 0, -size * 0.6, { size, min: size, width: 5000, fam: BIG, color, align: "center" });
  ctx.restore();
}

// A torn paper note, taped on.
function label(s, text, x, y, at, { size = 58, rot = 0, until = null, fill = C.sheet, color = C.ink, width = 900 } = {}) {
  const { ctx } = s, f = fit(ctx, text, { size, width, fam: NOTE }), w = f.widest + size * 1.1, h = f.height + size * 0.5;
  pop(s, at, x, y, () => {
    ctx.translate(x, y); ctx.rotate(rot);
    G.tornPaper(ctx, -w / 2, -h / 2, w, h, { seed: seedOf(text), fill });
    say(ctx, text, 0, -f.height / 2, { size, width, fam: NOTE, align: "center", color });
    G.tape(ctx, -w / 2 + 12, -h / 2 + 2, 66, 24, -0.6, 3); G.tape(ctx, w / 2 - 12, -h / 2 + 2, 66, 24, 0.55, 5);
  }, { until });
}

// ---------- layers that do not move are drawn three times and reused, so the lines still wobble ----------
const cache = new Map();
function cached(ctx, key, draw) {
  const v = G.boil % 3, id = `${key}|${v}`;
  let c = cache.get(id);
  if (!c) {
    c = G.makeCanvas(G.W, G.H);
    const keep = G.boil;
    G.boil = v; draw(c.getContext("2d")); G.boil = keep;
    if (cache.size > 24) cache.delete(cache.keys().next().value);
  } else cache.delete(id);
  cache.set(id, c);
  ctx.drawImage(c, 0, 0);
}

function gradient(ctx, a, b, h = G.H * 0.75) { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(-200, -200, G.W + 400, G.H + 400); }
function sun(ctx, x, y, r, t, face) {
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + t * 0.15; G.line(ctx, [[x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2], [x + Math.cos(a) * r * 1.55, y + Math.sin(a) * r * 1.55]], { color: "#F2A23A", lw: r * 0.1, seed: 20 + i }); }
  G.ellipse(ctx, x, y, r, r, { fill: "#F9C74F", lw: 5, seed: 19, hatch: { color: "rgba(200,110,20,0.25)", gap: 9 } });
  if (face) { for (const k of [-1, 1]) G.ellipse(ctx, x + k * r * 0.3, y - r * 0.1, r * 0.08, r * 0.11, { fill: C.ink, lw: 1, seed: 5 }); G.line(ctx, [[x - r * 0.28, y + r * 0.25], [x, y + r * 0.4], [x + r * 0.28, y + r * 0.25]], { lw: r * 0.06, seed: 6 }); }
}
const BACKDROPS = {
  paper(ctx) {
    G.bg(ctx, C.paper); ctx.globalAlpha = 0.28;
    for (let x = 0; x < G.W; x += 80) G.line(ctx, [[x, 0], [x, G.H]], { color: "#9DB4BE", lw: 1.5, seed: x, amp: 0.3 });
    for (let y = 0; y < G.H; y += 80) G.line(ctx, [[0, y], [G.W, y]], { color: "#9DB4BE", lw: 1.5, seed: y + 5, amp: 0.3 });
    ctx.globalAlpha = 1;
  },
  kraft(ctx) { G.bg(ctx, "#CDB68E"); G.hatch(ctx, [0, 0, G.W, G.H], { color: "rgba(110,80,40,0.07)", gap: 16, seed: 9 }); },
  desk(ctx) { G.bg(ctx, "#B98A5E"); for (let i = 0; i < 7; i++) { const y = (i * G.H) / 6; G.line(ctx, [[-20, y], [G.W + 20, y + 14]], { color: "#8E6444", lw: 5, seed: 70 + i }); } G.hatch(ctx, [0, 0, G.W, G.H], { color: "rgba(80,45,20,0.08)", gap: 22, angle: 0.03, seed: 4 }); },
  space(ctx) { gradient(ctx, "#10152F", "#27305C", G.H); for (let i = 0; i < 70; i++) G.star(ctx, U.hash(i, 1) * G.W, U.hash(i, 2) * G.H, 3 + 5 * U.hash(i, 3), { fill: "#FFF1D2", seed: 200 + i, lw: 1 }); },
  evening(ctx) { gradient(ctx, "#243056", "#E39A6B", G.H * 0.9); for (let i = 0; i < 26; i++) G.star(ctx, U.hash(i, 1) * G.W, U.hash(i, 2) * G.H * 0.35, 4 + 4 * U.hash(i, 3), { fill: "#FFF1D2", seed: 200 + i }); G.poly(ctx, [[-20, G.H * 0.885], [G.W + 20, G.H * 0.885], [G.W + 20, G.H + 20], [-20, G.H + 20]], { fill: "#6F8A58", lw: 8, seed: 14, hatch: { color: "rgba(20,40,20,0.14)", gap: 16 } }); },
  dusk(ctx) { gradient(ctx, "#151B3F", "#C9705A"); for (let i = 0; i < 40; i++) G.star(ctx, U.hash(i, 1) * G.W, U.hash(i, 2) * G.H * 0.5, 4 + 5 * U.hash(i, 3), { fill: "#FFF1D2", seed: 200 + i }); G.ellipse(ctx, G.W / 2, G.H * 1.9, G.W * 0.9, G.H * 1.16, { fill: "#3F7FA6", lw: 8, seed: 12, hatch: { color: "rgba(255,255,255,0.14)", gap: 16 } }); },
  sky(ctx) { gradient(ctx, "#7FC4D6", "#E9F3EC", G.H); for (const [x, y, k] of [[0.62, 0.2, 1], [0.9, 0.42, 0.8], [0.3, 0.3, 0.7]]) { for (const [dx, dy, r] of [[-90, 10, 60], [0, -20, 85], [95, 12, 62]]) G.ellipse(ctx, x * G.W + dx * k, y * G.H + dy * k, r * k * 1.3, r * k * 0.8, { fill: "#fff", stroke: "rgba(90,120,140,0.35)", lw: 3, seed: 30 + dx + x * 9 }); } },
  desert(ctx) {
    gradient(ctx, "#7FC4D6", "#F8E3B4"); const y = G.H * 0.74, k = G.W / 1920;
    G.poly(ctx, [[-60, y], [180, y - 90], [420, y - 40], [700, y - 150], [980, y - 60], [1250, y - 120], [1560, y - 30], [1800, y - 100], [1990, y - 50], [1990, y + 40], [-60, y + 40]].map(([a, b]) => [a * k, b]), { fill: "#A98BA0", lw: 4, seed: 3, hatch: { color: "rgba(60,30,60,0.18)", gap: 10 } });
    G.poly(ctx, [[-60, y], [G.W + 60, y - 6], [G.W + 60, G.H + 60], [-60, G.H + 60]], { fill: "#E9CF9C", lw: 5, seed: 4, hatch: { color: "rgba(150,100,40,0.16)", gap: 12 } });
    for (const [x, dy, s] of [[210, 90, 1], [1500, 60, 0.7], [1770, 170, 1.2], [860, 40, 0.5]]) for (let i = -2; i <= 2; i++) G.line(ctx, [[x * k, y + dy], [x * k + i * 14 * s, y + dy - (44 - Math.abs(i) * 9) * s]], { color: "#6E7F45", lw: 5 * s, seed: 60 + i + x });
  },
};

// ---------- photos and clips ----------
function source(s, asset, x, y, width, align = "left") {
  const text = `${asset.kind === "video" ? "Video" : "Photo"}: ${asset.credit}`;
  say(s.ctx, text, x, y, { size: 26, min: 18, width, fam: TYPE, color: "#fff", stroke: "rgba(20,15,10,0.85)", strokeW: 7, align, boil: 0 });
}
function cover(ctx, img, x, y, w, h, zoom = 1, focus = [0.5, 0.5]) {
  const k = Math.max(w / img.width, h / img.height) * zoom, iw = img.width * k, ih = img.height * k;
  ctx.drawImage(img, x + clamp(w / 2 - focus[0] * iw, w - iw, 0), y + clamp(h / 2 - focus[1] * ih, h - ih, 0), iw, ih);
}
// A picture, or the part of it that `crop` [left, top, right, bottom] keeps, from 0 to 1.
function picture(s, it) {
  const asset = s.show.images[it.asset], key = (it.crop || []).join();
  if (!key) return asset.img;
  const [x0, y0, x1, y1] = it.crop, cut = (asset.cuts ??= {});
  if (!cut[key]) { const c = (cut[key] = document.createElement("canvas")); c.width = asset.img.width * (x1 - x0); c.height = asset.img.height * (y1 - y0); c.getContext("2d").drawImage(asset.img, -asset.img.width * x0, -asset.img.height * y0); }
  return cut[key];
}
// A taped print. `h` defaults to the picture's own shape.
function photo(s, it, at) {
  const { ctx, t } = s, asset = s.show.images[it.asset], img = picture(s, it), w = it.w, h = it.h || (w * img.height) / img.width, b = 20;
  ctx.save();
  ctx.translate(it.x, it.y); ctx.rotate(it.rot ?? 0.02 * (seedOf(it.asset) % 2 ? 1 : -1));
  G.tornPaper(ctx, -w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b, { fill: C.sheet, seed: seedOf(it.asset), tear: 1.5, edge: null });
  ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
  cover(ctx, img, -w / 2, -h / 2, w, h, 1.02 + (it.push ?? 0.07) * clamp((t - at) / 8), it.focus);
  ctx.restore();
  G.tape(ctx, 0, -h / 2 - b + 4, 120, 32, 0.04, 3);
  source(s, asset, -w / 2 + 14, h / 2 - 40, w - 28);
  if (it.caption) { ctx.save(); label(s, it.caption, w / 2 - Math.min(w * 0.3, 260), -h / 2 + 6, at + 0.4, { size: 48, rot: 0.03, width: w * 0.8 }); ctx.restore(); }
  ctx.restore();
}
// Old footage plays on an old telly.
function clip(s, it, at) {
  const { ctx, t } = s, reel = s.show.clips[it.key], w = it.w, h = it.h || w * 0.72, b = w * 0.055;
  ctx.save();
  ctx.translate(it.x, it.y); ctx.rotate(it.rot ?? 0);
  G.line(ctx, [[-w * 0.05, -h / 2 - b], [-w * 0.2, -h / 2 - b - w * 0.16]], { lw: 8, seed: 11 }); G.line(ctx, [[w * 0.05, -h / 2 - b], [w * 0.22, -h / 2 - b - w * 0.14]], { lw: 8, seed: 12 });
  G.rrect(ctx, -w / 2 - b, -h / 2 - b, w + b * 4.2, h + b * 2, 40, { fill: "#8A5A3B", lw: 8, seed: 13, hatch: { color: "rgba(40,20,10,0.2)", gap: 11, angle: 0.02 } });
  for (const [i, y] of [[0, -0.3], [1, -0.08]]) { G.ellipse(ctx, w / 2 + b * 1.6, h * y, b * 0.75, b * 0.75, { fill: "#E9DFC8", lw: 5, seed: 14 + i }); G.line(ctx, [[w / 2 + b * 1.6, h * y], [w / 2 + b * (1.6 + 0.5 * Math.cos(i + 1)), h * y - b * 0.5]], { lw: 6, seed: 16 + i }); }
  for (let i = 0; i < 5; i++) G.line(ctx, [[w / 2 + b, h * (0.14 + i * 0.06)], [w / 2 + b * 2.2, h * (0.14 + i * 0.06)]], { lw: 5, seed: 18 + i });
  const pts = G.rrPts(-w / 2, -h / 2, w, h, 46);
  ctx.save(); ctx.beginPath(); G.path(ctx, pts); ctx.clip();
  const frame = reel.frames[Math.min(reel.frames.length - 1, Math.max(0, Math.floor((t - at) * reel.fps)))];
  if (frame) { const [x0, y0, x1, y1] = it.crop || [0.05, 0.03, 0.95, 0.97]; const sw = frame.width * (x1 - x0), sh = frame.height * (y1 - y0), k = Math.max(w / sw, h / sh); ctx.drawImage(frame, frame.width * x0 + (sw - w / k) / 2, frame.height * y0 + (sh - h / k) / 2, w / k, h / k, -w / 2, -h / 2, w, h); }
  ctx.fillStyle = "rgba(20,20,30,0.10)"; for (let y = -h / 2 + ((t * 40) % 6); y < h / 2; y += 6) ctx.fillRect(-w / 2, y, w, 2);
  source(s, reel, -w / 2 + 26, h / 2 - 46, w - 52);
  ctx.restore();
  G.shape(ctx, pts, { lw: 8, seed: 21 });
  if (it.caption) label(s, it.caption, 0, -h / 2 - b * 0.5, at + 0.4, { size: 48, rot: -0.02, width: w * 0.9 });
  ctx.restore();
}

// ---------- drawing items ----------
const paths = new Map();
// Turn SVG path data into points, so it gets the same pencil line as everything else.
function outline(d) {
  if (!paths.has(d)) {
    const parts = d.match(/M[^M]*/g).map((part) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", "path");
      node.setAttribute("d", part);
      const n = node.getTotalLength(), k = Math.max(2, Math.round(n / 16)), closed = /z\s*$/i.test(part);
      return { closed, points: Array.from({ length: closed ? k : k + 1 }, (_, i) => { const p = node.getPointAtLength((n * i) / k); return [p.x, p.y]; }) };
    });
    paths.set(d, parts);
  }
  return paths.get(d);
}
const partOf = (points, p) => (p >= 1 ? points : points.slice(0, Math.max(2, Math.ceil(points.length * p))));
function subdivide(points, step = 18) {
  const out = [];
  points.slice(0, -1).forEach((a, i) => { const b = points[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); });
  return [...out, points.at(-1)];
}
function stroke(ctx, it, points, p, seed) {
  if (p <= 0) return;
  ctx.save();
  if (it.dashed) ctx.setLineDash([18, 16]);
  G.line(ctx, partOf(subdivide(points), p), { color: tone(it.tone), lw: it.width || 6, seed });
  ctx.restore();
}
function springPoints(x1, y1, x2, y2, turns, width) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, out = [[x1, y1]];
  for (let i = 0; i < turns * 2; i++) { const f = (i + 0.5) / (turns * 2), k = i % 2 ? 1 : -1; out.push([x1 + dx * f - (dy / len) * width * k, y1 + dy * f + (dx / len) * width * k]); }
  return [...out, [x2, y2]];
}
const HATCH = { color: "rgba(40,25,15,0.13)", gap: 11 };

function drawItem(s, it, index) {
  const { ctx, t } = s, at = s.time(it.at), until = it.until ? s.time(it.until) : null, seed = 100 + index * 7;
  if ((it.at && t < at) || (until !== null && t > until + 0.3)) return;
  const drawn = ["line", "arrow", "path"].includes(it.kind) && !it.fill;
  const p = it.at && drawn ? soft((t - at) / (it.dur || 0.7)) : 1;
  let dx = 0, dy = 0, turn = 0, size = 1;
  for (const m of it.move || []) { const from = s.time(m.at), raw = clamp((t - from) / (m.to_at ? s.time(m.to_at) - from : m.dur || 0.8)), q = m.ease === "in" ? raw * raw : m.ease === "linear" ? raw : m.ease === "bounce" ? ease.outBounce(raw) : soft(raw); dx += (m.dx || 0) * q; dy += (m.dy || 0) * q; turn += (m.rotate || 0) * q; size *= lerp(1, m.scale ?? 1, q); }
  if (it.bob) dy += it.bob * Math.sin(t * 2.4 + index);
  const pivot = it.pivot || [(it.x || 0) + (it.kind === "rect" ? it.w / 2 : 0), (it.y || 0) + (it.kind === "rect" ? it.h / 2 : 0)];
  ctx.save();
  if (until !== null) ctx.globalAlpha *= 1 - clamp((t - until) / 0.25);
  if (it.alpha) ctx.globalAlpha *= it.alpha;
  ctx.translate(pivot[0] + dx, pivot[1] + dy); ctx.rotate((turn * Math.PI) / 180 + (it.spin || 0) * (t - at)); ctx.scale(size, size); ctx.translate(-pivot[0], -pivot[1]);
  const draw = () => {
    const look = { fill: it.fill ? tone(it.fill, null) : null, stroke: tone(it.tone), lw: it.width || 6, seed, hatch: it.fill && !["sheet", "film", "white"].includes(it.fill) ? HATCH : null };
    if (it.kind === "rect") { if (it.dashed) stroke(ctx, it, [[it.x, it.y], [it.x + it.w, it.y], [it.x + it.w, it.y + it.h], [it.x, it.y + it.h], [it.x, it.y]], 1, seed); else G.rrect(ctx, it.x, it.y, it.w, it.h, it.r ?? 6, look); }
    else if (it.kind === "circle") { ctx.save(); if (it.dashed) ctx.setLineDash([18, 16]); G.ellipse(ctx, it.x, it.y, it.r, it.r, { ...look, second: !it.dashed }); ctx.restore(); }
    else if (it.kind === "path") for (const part of outline(it.d)) { if (it.fill) G.shape(ctx, part.points, { ...look, closed: part.closed }); else { ctx.save(); if (it.dashed) ctx.setLineDash([18, 16]); G.line(ctx, partOf(part.closed ? [...part.points, part.points[0]] : part.points, p), { color: look.stroke, lw: look.lw, seed }); ctx.restore(); } }
    else if (it.kind === "line") stroke(ctx, it, [[it.x1, it.y1], [it.x2, it.y2]], p, seed);
    else if (it.kind === "arrow") {
      const a = Math.atan2(it.y2 - it.y1, it.x2 - it.x1), h = it.head || 34, x = lerp(it.x1, it.x2, p), y = lerp(it.y1, it.y2, p);
      stroke(ctx, it, [[it.x1, it.y1], [x - Math.cos(a) * h * 0.7, y - Math.sin(a) * h * 0.7]], 1, seed);
      G.poly(ctx, [0, 2.55, -2.55].map((o) => (o ? [x + Math.cos(a + o) * h, y + Math.sin(a + o) * h] : [x, y])), { fill: look.stroke, stroke: look.stroke, lw: 3, seed: seed + 1, step: 12 });
    } else if (it.kind === "spring") {
      let end = 0;
      for (const q of it.squeeze || []) end += (q.dy || 0) * soft((t - s.time(q.at)) / (q.dur || 0.8));
      G.line(ctx, springPoints(it.x1, it.y1, it.x2, it.y2 + end, it.turns || 6, it.coil || 26), { color: look.stroke, lw: look.lw, seed, step: 60, amp: 0.7 });
    } else if (it.kind === "label") {
      const z = (it.size || 50) * s.labels;
      say(ctx, it.text, it.x, it.y, { size: z, min: z * 0.6, width: it.w || 640, height: it.h, align: it.anchor === "start" ? "left" : it.anchor === "end" ? "right" : "center", valign: "middle", color: look.stroke, fam: it.display ? BIG : it.note ? NOTE : HAND });
      if (it.tx !== undefined) { G.line(ctx, [[it.lx ?? it.x, it.ly ?? it.y + z * 0.7], [it.tx, it.ty]], { color: look.stroke, lw: 4, seed }); G.ellipse(ctx, it.tx, it.ty, 8, 8, { fill: look.stroke, stroke: look.stroke, lw: 1, seed }); }
    } else if (it.kind === "photo") photo(s, it, at);
    else if (it.kind === "clip") clip(s, it, at);
    else if (it.kind === "stamp") stamp(s, it.text, it.x, it.y, at, { size: (it.size || 80) * Math.min(1.15, s.labels), color: tone(it.tone, C.alert), rot: it.rot ?? -0.06 });
    else if (it.kind === "note") label(s, it.text, it.x, it.y, at, { size: (it.size || 58) * s.labels, rot: it.rot ?? 0.02, width: it.w || 900, color: tone(it.tone) });
    else if (it.kind === "bubble") G.bubble(ctx, it.text, it.x, it.y, it.tx, it.ty, t, at, until ?? 1e9, { size: (it.size || 54) * s.labels });
    else if (it.kind === "prop") { if (!PROPS[it.name]) throw new Error(`unknown prop: ${it.name}`); ctx.translate(it.x, it.y); ctx.rotate(((it.rot || 0) * Math.PI) / 180); ctx.scale((it.s || 1) * (it.flip ? -1 : 1), it.s || 1); PROPS[it.name](s, it, at, seed); }
    else throw new Error(`unknown drawing kind: ${it.kind}`);
  };
  if (it.at && !drawn && !["stamp", "note", "bubble"].includes(it.kind) && it.pop !== false) pop(s, at, pivot[0], pivot[1], draw); else draw();
  ctx.restore();
}

// The box around a set of items, before they move, so a drawing can be fitted to its space.
function extent(items) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  const add = (x, y) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); };
  for (const it of items) {
    if (it.kind === "rect") { add(it.x, it.y); add(it.x + it.w, it.y + it.h); }
    else if (it.kind === "circle") { add(it.x - it.r, it.y - it.r); add(it.x + it.r, it.y + it.r); }
    else if (it.kind === "path") for (const part of outline(it.d)) part.points.forEach(([x, y]) => add(x, y));
    else if (it.x1 !== undefined) { add(it.x1, it.y1); add(it.x2, it.y2); }
    else if (it.kind === "label") { const w = Math.min(it.w || 640, String(it.text).length * (it.size || 50) * 0.42), x = it.anchor === "start" ? it.x + w / 2 : it.anchor === "end" ? it.x - w / 2 : it.x; add(x - w / 2, it.y - 40); add(x + w / 2, it.y + 40); }
    else if (it.w) { const h = it.h || it.w * 0.72; add(it.x - it.w / 2 - 30, it.y - h / 2 - 30); add(it.x + it.w / 2 + 30, it.y + h / 2 + 30); }
    else { const [w, h] = it.box || [0, 0]; add(it.x - w / 2, it.y - h / 2); add(it.x + w / 2, it.y + h / 2); }
  }
  return { x: a, y: b, w: c - a, h: d - b };
}

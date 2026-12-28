// What is laid over the stage: whole-frame photographs and footage, marks on them, big words, and the odd joke. Positions are on a 1920 x 1080 frame.
// `pin: [x, y, z]` ties an item to a place on the stage. In Shorts an item's `tall` fields replace the wide ones; `tall: false` leaves it out.
const RED = "#E3170A";
function rough(ctx, pts, color, lw, p = 1) { const all = partOf(subdivide(pts, 26), p); for (const [c, w] of [["#fff", lw + 10], [color, lw]]) { shapePath(ctx, all.length > 2 ? all : [...all, all.at(-1)], false); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); } }
const ring = (x, y, rx, ry) => Array.from({ length: 40 }, (_, i) => { const a = -2.2 + (i / 39) * 6.9, k = 1 + 0.05 * Math.sin(i * 0.4) + i * 0.0016; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; });

// Where a picture sits in the frame: from `zoom` and `focus` to `to_zoom` and `to_focus` over its time on screen. Returns the mapping for its marks.
function lay(s, it, w, h, at, until) {
  const p = soft(clamp((s.t - at) / Math.max(0.5, until - at))) * 0.5 + 0.5 * clamp((s.t - at) / Math.max(0.5, until - at)), kick = 1 + 0.05 * Math.exp(-(s.t - at) * 9), f = it.focus || [0.5, 0.5], g = it.to_focus || f, z = lerp(it.zoom || 1, it.to_zoom ?? (it.zoom || 1) * 1.07, p) * kick, k = Math.max(G.W / w, G.H / h) * z, fx = lerp(f[0], g[0], p), fy = lerp(f[1], g[1], p);
  const x = clamp(G.W / 2 - fx * w * k, G.W - w * k, 0), y = clamp((s.tall ? G.H * 0.44 : G.H / 2) - fy * h * k, G.H - h * k, 0);
  return { x, y, k, w: w * k, h: h * k };
}
function marks(s, it, m) {
  for (const q of it.marks || []) {
    const at = s.time(q.at), u = s.t - at; if (u < 0) continue; const X = (v) => m.x + v * m.w, Y = (v) => m.y + v * m.h, p = clamp(u / 0.38);
    if (q.kind === "circle") rough(s.ctx, ring(X(q.x), Y(q.y), q.rx * m.w, q.ry * m.h), RED, 15, p);
    if (q.kind === "arrow") { const [a, b, c, d] = [X(q.x1), Y(q.y1), X(q.x2), Y(q.y2)], e = [lerp(a, c, p), lerp(b, d, p)], t = Math.atan2(d - b, c - a); rough(s.ctx, [[a, b], [(a + e[0]) / 2 + (d - b) * 0.05, (b + e[1]) / 2 - (c - a) * 0.05], e], RED, 17); if (p > 0.6) for (const o of [2.55, -2.55]) rough(s.ctx, [e, [e[0] + Math.cos(t + o) * 62, e[1] + Math.sin(t + o) * 62]], RED, 17); }
    if (q.kind === "text") big(s, { ...q, x: X(q.x), y: Y(q.y) }, at);
  }
}
const credit = (s, asset, text) => say(s.ctx, text || `${asset.kind === "video" ? "Footage" : "Photo"}: ${asset.credit}`, s.tall ? 60 : 44, s.tall ? 372 : 1022, { size: 25, min: 18, width: 1000, height: 34, fam: TYPE, color: "#fff", stroke: "rgba(20,15,10,0.8)", strokeW: 6, boil: 0 });
function chip(s, text, x, y, u, { size = 44, color = INK, fill = "#FFFDF4", align = "left", rot = 0 } = {}) { const f = fit(s.ctx, text, { size, width: s.tall ? 860 : 1100, fam: TYPE, leading: 1.2 }), w = f.widest + size * 0.9, h = f.height + size * 0.55, p = ease.outCubic(clamp(u / 0.25)); if (p <= 0) return; const { ctx } = s, left = align === "center" ? x - w / 2 : align === "right" ? x - w : x; ctx.save(); ctx.translate(left + w / 2, y + h / 2); ctx.rotate(rot); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w * p, h, 10); ctx.save(); ctx.shadowColor = "rgba(30,20,10,0.35)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; ctx.fillStyle = fill; ctx.fill(); ctx.restore(); ctx.clip(); say(ctx, text, -f.widest / 2, -f.height / 2 + size * 0.06, { size, width: s.tall ? 860 : 1100, fam: TYPE, leading: 1.2, color, boil: 0 }); ctx.restore(); }
// Big words that slam in. `style`: "slam" (default), "rise", or "type" for one word at a time.
function big(s, it, at) {
  const { ctx } = s, u = s.t - at, size = (it.size || 130) * (s.tall ? 0.86 : 1), o = { size, min: 40, width: it.w || (s.tall ? 940 : 1500), height: it.h, fam: BIG, leading: 1.02, align: it.align || "center", valign: "middle", color: it.color || "#fff", stroke: it.stroke || INK, strokeW: Math.max(12, size * 0.17), boil: 0 };
  const k = it.style === "rise" ? 1 : lerp(1.9, 1, ease.outCubic(clamp(u / 0.13))) * (1 + 0.06 * Math.exp(-u * 7) * Math.sin(u * 32)), a = clamp(u / 0.07), dy = it.style === "rise" ? 60 * (1 - ease.outCubic(clamp(u / 0.3))) : 0;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(it.x, it.y + dy); ctx.rotate(it.rot ?? 0); ctx.scale(k, k); say(ctx, it.text, 0, 0, o); ctx.restore();
}

const OVER = {
  // A photograph filling the frame. asset, focus, zoom, to_focus, to_zoom, marks, crop
  photo_full(s, it, at, until) { const { ctx } = s, img = picture(s, it), m = lay(s, it, img.width, img.height, at, until); ctx.drawImage(img, m.x, m.y, m.w, m.h); marks(s, it, m); s.credits.push([s.show.images[it.asset], it.credit]); },
  // Two copies of a photograph, one small and whole, one filling the back out of focus: for tall pictures in a wide frame.
  photo_fit(s, it, at, until) {
    const { ctx } = s, img = picture(s, it), u = clamp((s.t - at) / Math.max(0.5, until - at)), b = G.scratch("back", 240, Math.round((240 * G.H) / G.W)), bc = b.getContext("2d"); bc.filter = "blur(5px) brightness(0.62) saturate(1.2)"; cover(bc, img, -8, -8, b.width + 16, b.height + 16, 1.05); bc.filter = "none"; ctx.imageSmoothingQuality = "high"; ctx.drawImage(b, 0, 0, G.W, G.H);
    const room = s.tall ? [980, 940] : [it.room || 1500, 1000], z = (it.zoom || 1) * lerp(1, it.to_zoom ?? 1.06, u), k = Math.min(room[0] / img.width, room[1] / img.height), w = img.width * k, h = img.height * k, cx = s.tall ? 540 : it.x ?? 960, cy = s.tall ? 850 : it.y ?? 540, r = it.rot ?? 0.012, pop1 = ease.outBack(clamp((s.t - at) / 0.32), 1.2);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(r * (0.4 + 0.6 * u)); ctx.scale(lerp(0.86, 1, pop1), lerp(0.86, 1, pop1)); ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18; ctx.fillStyle = "#FFFDF6"; ctx.fillRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28); ctx.restore(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.save(); ctx.clip(); const f = it.focus || [0.5, 0.5], iw = w * z, ih = h * z, ix = -w / 2 - (iw - w) * f[0], iy = -h / 2 - (ih - h) * f[1]; ctx.drawImage(img, ix, iy, iw, ih); ctx.restore(); marks(s, it, { x: ix, y: iy, w: iw, h: ih }); ctx.restore(); s.credits.push([s.show.images[it.asset], it.credit]);
  },
  // A print dropped on top of the stage, so the scene carries on around it. asset, x, y, w, rot, crop, focus, text (handwritten under the picture)
  snap(s, it, at, until) {
    const { ctx } = s, img = picture(s, it), u = s.t - at, w = it.w || (s.tall ? 800 : 760), h = it.h || (w * img.height) / img.width, foot = it.text ? 84 : 20, k = lerp(1.35, 1, ease.outBack(clamp(u / 0.26), 1.5)), x = it.x ?? (s.tall ? 540 : 1380), y = it.y ?? (s.tall ? 760 : 470);
    ctx.save(); ctx.globalAlpha *= clamp(u / 0.08); ctx.translate(x, y); ctx.rotate((it.rot ?? 0.04) + 0.012 * clamp(u / Math.max(0.5, until - at))); ctx.scale(k, k);
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 34; ctx.shadowOffsetY = 16; ctx.fillStyle = "#FFFDF6"; ctx.fillRect(-w / 2 - 20, -h / 2 - 20, w + 40, h + 20 + foot); ctx.restore();
    ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.save(); ctx.clip(); ctx.imageSmoothingQuality = "high"; cover(ctx, img, -w / 2, -h / 2, w, h, lerp(1.02, 1.08, clamp(u / Math.max(0.5, until - at)))); ctx.restore();
    if (it.text) say(ctx, it.text, 0, h / 2 + 44, { size: 54, min: 30, width: w * 0.94, fam: NOTE, align: "center", valign: "middle", color: INK, boil: 0 });
    ctx.restore(); s.credits.push([s.show.images[it.asset], it.credit]);
  },
  // Footage filling the frame.
  clip_full(s, it, at, until) { const { ctx } = s, reel = s.show.clips[it.key], n = Math.min(reel.frames.length - 1, Math.max(0, Math.floor((s.t - at) * reel.fps * (it.rate || 1)))), f = reel.frames[n], [x0, y0, x1, y1] = it.crop || [0.02, 0.02, 0.98, 0.98], c = G.scratch("reel", Math.round(f.width * (x1 - x0)), Math.round(f.height * (y1 - y0))); c.getContext("2d").drawImage(f, -f.width * x0, -f.height * y0); const m = lay(s, { to_zoom: (it.zoom || 1) * 1.03, ...it }, c.width, c.height, at, until); ctx.imageSmoothingQuality = "high"; ctx.drawImage(c, m.x, m.y, m.w, m.h); marks(s, it, m); s.credits.push([reel, it.credit]); },
  big: (s, it, at) => big(s, it, at),
  chip: (s, it, at) => chip(s, it.text, it.x, it.y, s.t - at, it),
  // A pointer from a label to a place on the stage.
  callout(s, it, at) { const { ctx } = s, u = s.t - at, p = clamp(u / 0.3), [px, py] = s.project(it.pin), x = it.x, y = it.y; rough(ctx, [[x, y], [lerp(x, px, p), lerp(y, py, p)]], it.color || RED, 9); if (p >= 1) { blob(ctx, px, py, 13, 13, it.color || RED, 0); } chip(s, it.text, x, y - 40, u, { size: 46, align: "center", ...it.look }); },
  circle(s, it, at) { const [x, y] = it.pin ? s.project(it.pin) : [it.x, it.y]; rough(s.ctx, ring(x + (it.pin ? it.x || 0 : 0), y + (it.pin ? it.y || 0 : 0), it.rx || it.r, it.ry || it.r), it.color || RED, 14, clamp((s.t - at) / 0.38)); },
  // Everything so far, drained of colour and held still: a freeze frame.
  mono(s, it) { const { ctx } = s; ctx.save(); ctx.globalCompositeOperation = "saturation"; ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, G.W, G.H); ctx.restore(); ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = it.tint || "#F0E3C8"; ctx.fillRect(0, 0, G.W, G.H); ctx.restore(); },
  shade(s, it, at) { const k = (it.alpha0 ?? 0.55) * clamp((s.t - at) / 0.3); s.ctx.fillStyle = `rgba(20,14,12,${k})`; s.ctx.fillRect(0, 0, G.W, G.H); },
  spot(s, it, at) { const { ctx } = s, [x, y] = it.pin ? s.project(it.pin) : [it.x, it.y], g = ctx.createRadialGradient(x, y, it.r * 0.7, x, y, it.r * 1.5); g.addColorStop(0, "rgba(14,10,16,0)"); g.addColorStop(1, `rgba(14,10,16,${0.72 * clamp((s.t - at) / 0.35)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, G.W, G.H); },
  rays(s, it, at) { const { ctx } = s, x = it.x, y = it.y; ctx.save(); ctx.globalAlpha = (it.alpha0 ?? 0.5) * clamp((s.t - at) / 0.2); ctx.fillStyle = it.color || "#FFF3B8"; ctx.translate(x, y); ctx.rotate(s.t * 0.12); for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(2300, -190); ctx.lineTo(2300, 190); ctx.fill(); } ctx.restore(); },
  speed(s, it) { const { ctx } = s, k = Math.floor(s.t * 15); ctx.fillStyle = it.color || "rgba(255,255,255,0.8)"; for (let i = 0; i < 46; i++) { const a = U.hash(i, 1) * 6.283, r0 = (0.62 + 0.3 * U.hash(i, k)) * G.W * 0.55, w = 0.006 + 0.013 * U.hash(i, 3); ctx.beginPath(); ctx.moveTo(G.W / 2 + Math.cos(a) * r0, G.H / 2 + Math.sin(a) * r0 * 0.7); ctx.lineTo(G.W / 2 + Math.cos(a - w) * 2200, G.H / 2 + Math.sin(a - w) * 2200); ctx.lineTo(G.W / 2 + Math.cos(a + w) * 2200, G.H / 2 + Math.sin(a + w) * 2200); ctx.fill(); } },
  // A title card of the "some time later" kind.
  timecard(s, it, at) { const { ctx } = s, c = it.color || "#2E8C86"; ctx.fillStyle = c; ctx.fillRect(0, 0, G.W, G.H); ctx.save(); ctx.translate(G.W / 2, G.H / 2); for (let i = 0; i < 24; i++) { ctx.rotate(Math.PI / 12); ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.05)"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(2400, -315); ctx.lineTo(2400, 315); ctx.fill(); } ctx.restore(); say(ctx, it.text, G.W / 2 + 3 * U.noise1(s.t * 4, 1), G.H / 2 - (s.tall ? 120 : 0), { size: s.tall ? 118 : 170, min: 60, width: G.W * 0.84, fam: NOTE, align: "center", valign: "middle", color: "#FFF3C9", stroke: INK, strokeW: 24, leading: 1.02 }); },
  bubble3(s, it, at) { // Something somebody says, from their mouth.
    const { ctx } = s, u = s.t - at, [px, py] = it.pin ? s.project(it.pin) : [it.tx, it.ty], size = it.size || 56, f = fit(ctx, it.text, { size, width: it.w || 560, fam: HAND }), w = f.widest + 76, h = f.height + 50, k = ease.outBack(clamp(u / 0.24), 1.7), x = it.x, y = it.y; ctx.save(); ctx.translate(px, py); ctx.scale(k, k); ctx.translate(-px, -py);
    const a = Math.atan2(py - y, px - x); ctx.beginPath(); ctx.ellipse(x, y, w * 0.6, h * 0.72, 0, 0, 7); ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + Math.cos(a - 1.2) * 46, y + Math.sin(a - 1.2) * 34); ctx.lineTo(px + (x - px) * 0.12, py + (y - py) * 0.12); ctx.lineTo(x + Math.cos(a + 1.2) * 46, y + Math.sin(a + 1.2) * 34); ctx.lineJoin = "round"; ctx.lineWidth = 14; ctx.stroke(); ctx.fillStyle = "#FFFDF7"; ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y, w * 0.6, h * 0.72, 0, 0, 7); ctx.fill(); say(ctx, it.text, x, y, { size, width: it.w || 560, fam: HAND, align: "center", valign: "middle", boil: 0 }); ctx.restore(); },
  zzz(s, it) { const [x, y] = s.project(it.pin); for (let i = 0; i < 3; i++) { const u = (s.t * 0.5 + i / 3) % 1; s.ctx.globalAlpha = 1 - u; say(s.ctx, "z", x + 30 + u * 90, y - u * 170, { size: 60 + 50 * u, fam: BIG, color: "#fff", stroke: INK, strokeW: 12, boil: 0 }); } s.ctx.globalAlpha = 1; },
  // A burst of white, as from a camera.
  flash(s, it, at) { s.ctx.fillStyle = `rgba(255,255,255,${Math.exp(-(s.t - at) * (it.decay || 7))})`; s.ctx.fillRect(0, 0, G.W, G.H); },
  // A live number: `param` of the prop with id `of`, such as a cart's tilt or a plate's bolts.
  readout(s, it, at) { const spec = s.scene.data.props.find((p) => p.id === it.of), v = keyed(s, spec, spec.keys)[it.param] || 0; big(s, { size: 170, ...it, text: `${(Math.floor(v * 10 ** (it.digits || 0) + 1e-6) / 10 ** (it.digits || 0)).toFixed(it.digits || 0)}${it.unit || ""}` }, at); },
  // Bars that grow. rows: [{text, value, at, color}], max, unit. numbers: false leaves the values off
  bars(s, it) { const { ctx } = s, w = it.w || (s.tall ? 900 : 1500), h = it.h || 120; it.rows.forEach((r, i) => { const u = s.t - s.time(r.at); if (u < 0) return; const p = ease.outCubic(clamp(u / (r.dur || 0.9))), y = it.y + i * (h + 92), x = it.x - w / 2, l = (w * r.value * p) / it.max; say(ctx, r.text, x, y - 66, { size: 52, width: w, height: 60, fam: BIG, color: "#fff", stroke: INK, strokeW: 11, boil: 0 }); ctx.beginPath(); ctx.roundRect(x, y, Math.max(20, l), h, 14); inked(ctx, r.color || "#F2B84B", 8); if (it.numbers !== false) say(ctx, `${Math.round(r.value * p)}${it.unit || ""}`, x + Math.max(20, l) - 24, y + h / 2, { size: 74, width: 400, fam: BIG, align: "right", valign: "middle", boil: 0 }); }); },
  confetti(s, it, at) { G.confetti(s.ctx, s.t, at, { n: 120, seed: 4 }); },
};

function overlay(s, d) {
  s.credits = [];
  (d.items || []).forEach((raw, i) => {
    if (s.tall && raw.tall === false) return;
    let it = { ...raw };
    if (s.tall) { if (it.tall) Object.assign(it, it.tall); if (!raw.tall && it.x !== undefined && !it.marks) { it.x = 540 + (it.x - 960) * 0.5; it.y = 400 + it.y * 0.56; } }
    const at = s.time(it.at) + (it.after || 0), until = it.until !== undefined ? s.time(it.until) + (it.until_after || 0) : s.end; if (s.t < at || s.t >= until) return;
    if (it.pin && !["callout", "circle", "spot", "bubble3", "zzz"].includes(it.kind)) { const [x, y] = s.project(it.pin); it.x = x + (raw.x || 0); it.y = y + (raw.y || 0); }
    s.ctx.save(); s.ctx.lineCap = s.ctx.lineJoin = "round";
    if (OVER[it.kind]) OVER[it.kind](s, it, at, until); else drawItem(s, { ...it, pop: it.pop }, i);
    s.ctx.restore();
  });
  if (s.credits.length) credit(s, ...s.credits.at(-1));
}

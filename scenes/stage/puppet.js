// The cast of the 3D stage: paper cut-out puppets with real acting. drawPuppet(ctx, style, pose) draws one, feet at 0,0, about 550 tall.
const INK = "#2A2320";
const PUPPET = { left: -330, top: -700, w: 660, h: 740, perMetre: 330 }; // The sheet of paper each puppet is cut from.

const darker = (hex, k = 0.82) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[16, 8, 0].map((b) => Math.min(255, Math.round(((n >> b) & 255) * k))).join()})`; };
const REST = { turn: 0, nod: 0, tilt: 0, lean: 0, hipX: 0, y: 0, hands: [[-96, -172], [96, -172]], grip: ["relax", "relax"], brow: 0, browIn: 0, browSkew: 0, lid: 0.16, wide: 0, look: [0, 0], smile: 0.15, cheek: 0, sweat: 0, sit: 0, step: 0, crouch: 0 };

// Where a gesture puts everything. Numbers blend from one act to the next, so nothing snaps.
const ACTS = {
  rest: {},
  explain: { hands: [[-150, -300], [150, -300]], grip: ["open", "open"], brow: 0.35, smile: 0.2 },
  present: { hands: [[-100, -180], [212, -330]], grip: ["relax", "open"], turn: 0.55, brow: 0.3, look: [0.7, 0], lean: 0.05 },
  presentL: { hands: [[-212, -330], [100, -180]], grip: ["open", "relax"], turn: -0.55, brow: 0.3, look: [-0.7, 0], lean: -0.05 },
  point: { hands: [[-92, -190], [222, -352]], grip: ["relax", "point"], turn: 0.7, look: [0.9, -0.1], brow: 0.2, lean: 0.07 },
  pointL: { hands: [[-222, -352], [92, -190]], grip: ["point", "relax"], turn: -0.7, look: [-0.9, -0.1], brow: 0.2, lean: -0.07 },
  pointUp: { hands: [[-92, -186], [132, -560]], grip: ["fist", "point"], brow: 0.8, wide: 0.15, look: [0.15, -0.2], tilt: -0.04 },
  pointDown: { hands: [[-92, -186], [150, -120]], grip: ["relax", "point"], brow: -0.1, look: [0.5, 0.8], nod: 0.6, turn: 0.35 },
  shrug: { hands: [[-196, -352], [196, -352]], grip: ["open", "open"], brow: 0.9, browIn: 0.5, smile: -0.35, tilt: 0.12, y: 8 },
  think: { hands: [[-20, -236], [48, -372]], grip: ["relax", "point"], look: [0.5, -0.75], brow: 0.3, browSkew: 0.6, turn: 0.25, smile: -0.1, tilt: 0.09 },
  akimbo: { hands: [[-88, -214], [88, -214]], grip: ["fist", "fist"], elbow: 1, brow: 0.1 },
  crossed: { hands: [[52, -262], [-52, -276]], grip: ["fist", "fist"], elbow: 1, brow: -0.25, lid: 0.32, smile: -0.15, lean: -0.03 },
  facepalm: { hands: [[-92, -180], [18, -424]], grip: ["relax", "open"], lid: 1, nod: 0.9, brow: -0.3, browIn: 0.6, smile: -0.5, tilt: 0.06, y: 6 },
  thumb: { hands: [[-92, -186], [140, -338]], grip: ["relax", "thumb"], brow: 0.5, smile: 0.7, cheek: 0.6, lid: 0.25 },
  wave: { hands: [[-92, -186], [160, -520]], grip: ["relax", "open"], brow: 0.6, smile: 0.6, cheek: 0.4, waves: 1 },
  cheer: { hands: [[-150, -590], [150, -590]], grip: ["fist", "fist"], brow: 1, wide: 0.3, smile: 1, cheek: 0.8, lid: 0, y: -14 },
  shock: { hands: [[-122, -400], [122, -400]], grip: ["open", "open"], brow: 1.2, wide: 0.8, lid: 0, smile: -0.4, y: -10, lean: -0.05, gape: 0.8 },
  horror: { hands: [[-74, -424], [74, -424]], grip: ["open", "open"], brow: 1, browIn: 0.9, wide: 0.7, lid: 0, smile: -0.8, gape: 0.9, sweat: 1 },
  freeze: { hands: [[-132, -240], [132, -240]], grip: ["open", "open"], brow: 0.9, wide: 0.6, lid: 0, smile: -0.2, sweat: 1, look: [0.9, 0] },
  sheepish: { hands: [[-92, -180], [64, -472]], grip: ["relax", "open"], look: [-0.6, 0.35], brow: 0.35, browIn: 0.9, smile: 0.35, tilt: 0.12, lid: 0.25 },
  proud: { hands: [[-88, -214], [88, -214]], grip: ["fist", "fist"], elbow: 1, nod: -0.45, lid: 0.6, smile: 0.7, brow: 0.4, y: -6, cheek: 0.3 },
  smug: { hands: [[52, -262], [-52, -276]], grip: ["fist", "fist"], elbow: 1, browSkew: 1, lid: 0.42, smile: 0.6, turn: 0.25, look: [0.5, 0] },
  flat: { hands: [[-94, -168], [94, -168]], lid: 0.45, brow: -0.15, smile: -0.12, look: [0, 0] },
  count: { hands: [[-92, -186], [126, -404]], grip: ["relax", "point"], brow: 0.35 },
  hold: { hands: [[-52, -262], [66, -262]], grip: ["fist", "fist"], look: [0, 0.6], nod: 0.25 },
  read: { hands: [[-74, -276], [74, -276]], grip: ["fist", "fist"], look: [0, 0.8], nod: 0.45, brow: -0.1 },
  phone: { hands: [[-92, -186], [98, -424]], grip: ["relax", "fist"], tilt: 0.09, look: [0.5, -0.3], brow: 0.3 },
  drive: { hands: [[-58, -278], [58, -278]], grip: ["fist", "fist"], look: [0, 0] },
  wipe: { hands: [[-92, -196], [150, -236]], grip: ["relax", "open"], look: [0.8, 0.6], turn: 0.5, nod: 0.35, lean: 0.12, scrub: 1 },
  stamp: { hands: [[-92, -186], [120, -232]], grip: ["relax", "fist"], look: [0.6, 0.6], turn: 0.35, nod: 0.3 },
  push: { hands: [[150, -300], [178, -262]], grip: ["open", "open"], turn: 0.8, lean: 0.17, brow: -0.4, look: [0.9, 0] },
  pushL: { hands: [[-178, -262], [-150, -300]], grip: ["open", "open"], turn: -0.8, lean: -0.17, brow: -0.4, look: [-0.9, 0] },
  sad: { hands: [[-86, -168], [86, -168]], brow: 0.2, browIn: 1, smile: -0.7, look: [0, 0.6], nod: 0.45, lid: 0.35 },
  listen: { brow: 0.35, look: [0.8, 0], turn: 0.45, tilt: 0.05 },
  listenL: { brow: 0.35, look: [-0.8, 0], turn: -0.45, tilt: -0.05 },
  squint: { hands: [[-92, -186], [70, -470]], grip: ["relax", "open"], lid: 0.62, brow: -0.5, look: [0.8, 0], turn: 0.55, lean: 0.12 },
};

const mix = (a, b, p) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], p)) : typeof a === "number" ? a + (b - a) * p : p > 0.35 ? b : a);
function blend(a, b, p) { const out = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = mix(a[k] ?? REST[k] ?? 0, b[k] ?? REST[k] ?? 0, p); return out; }
const settle = (u) => (u >= 1 ? 1 : 1 - Math.exp(-6 * u) * Math.cos(5.2 * u)); // Quick, with one small overshoot.

// A letter's mouth: how open, how wide, how round, and whether the lips or teeth close it.
const SOUNDS = { a: [0.95, 0.6, 0], e: [0.5, 0.95, 0], i: [0.55, 0.85, 0], y: [0.35, 0.9, 0], o: [0.75, 0.2, 0.9], u: [0.45, 0.1, 1], w: [0.25, 0, 1], m: [0, 0.45, 0], b: [0, 0.45, 0], p: [0, 0.45, 0], f: [0.12, 0.6, 0], v: [0.12, 0.6, 0], l: [0.4, 0.6, 0], t: [0.25, 0.65, 0], d: [0.25, 0.65, 0], s: [0.14, 0.85, 0], z: [0.14, 0.85, 0], r: [0.3, 0.3, 0.5], n: [0.25, 0.6, 0], k: [0.35, 0.5, 0], g: [0.35, 0.5, 0], c: [0.3, 0.6, 0], h: [0.4, 0.5, 0], j: [0.3, 0.3, 0.5], x: [0.2, 0.7, 0], q: [0.3, 0.2, 0.8] };
function speech(words, t, loud) {
  const w = words.find((q) => t >= q.start - 0.03 && t < q.end + 0.05);
  if (!w || loud < 0.03) return { open: 0, wide: 0.5, round: 0, on: 0 };
  const letters = [...w.word.toLowerCase().replace(/[^a-z]/g, "")].filter((c, i, all) => c !== all[i - 1]);
  if (!letters.length) return { open: loud * 0.7, wide: 0.5, round: 0, on: 1 };
  const f = U.clamp((t - w.start) / Math.max(0.08, w.end - w.start)) * (letters.length - 0.001), a = SOUNDS[letters[Math.floor(f)]] || SOUNDS.n, b = SOUNDS[letters[Math.min(letters.length - 1, Math.floor(f) + 1)]] || a, p = U.smooth(f % 1);
  const at = (i) => a[i] + (b[i] - a[i]) * p;
  return { open: at(0) * (0.45 + 0.65 * Math.min(1, loud)), wide: at(1), round: at(2), on: 1 };
}

// ---- drawing ----
const shapePath = (ctx, pts, closed = true) => { // A smooth line through points.
  ctx.beginPath();
  const n = pts.length;
  if (closed) { ctx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2); for (let i = 0; i < n; i++) { const q = pts[(i + 1) % n]; ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + q[0]) / 2, (pts[i][1] + q[1]) / 2); } ctx.closePath(); } else { ctx.moveTo(...pts[0]); for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); ctx.lineTo(...pts[n - 1]); }
};
const inked = (ctx, fill, lw = 5, ink = INK) => { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = ink; ctx.stroke(); } };
const blob = (ctx, x, y, rx, ry, fill, lw = 4, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, 7); inked(ctx, fill, lw); };
const curve = (ctx, pts, color, lw) => { shapePath(ctx, pts, false); ctx.lineWidth = lw; ctx.strokeStyle = color; ctx.stroke(); };
const tube = (ctx, pts, color, w, ink = 5) => { curve(ctx, pts, INK, w + ink * 2); curve(ctx, pts, color, w); };

function drawHand(ctx, x, y, angle, kind, skin, side) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(kind === "thumb" ? 0 : angle); ctx.scale(1, kind === "thumb" ? side : side * (Math.cos(angle) < 0 ? -1 : 1) * side);
  const fingers = { open: [[30, -15, 0.35], [36, -5, 0.1], [35, 6, -0.1], [29, 16, -0.3]], point: [[48, -15, 0], [25, -3, 0], [24, 6, 0], [21, 14, 0]], relax: [[24, -8, 0], [26, 1, 0], [23, 10, 0]], fist: [], thumb: [] }[kind] || [];
  const thumb = { open: [[2, -14], [10, -34]], point: [[-2, 2], [15, 7]], relax: [[4, -12], [16, -20]], fist: [[4, -8], [18, -13]], thumb: [[-3, -10], [-6, -33]] }[kind];
  const lines = [...fingers.map(([l, o, a]) => [[6, o * 0.75], [6 + (l - 6) * Math.cos(a), o - (l - 6) * Math.sin(a) * 0.55]]), thumb];
  for (const l of lines) { ctx.beginPath(); ctx.moveTo(...l[0]); ctx.lineTo(...l[1]); ctx.lineWidth = kind === "thumb" ? 27 : 19; ctx.strokeStyle = INK; ctx.stroke(); }
  blob(ctx, 4, 0, kind === "thumb" ? 25 : 20, kind === "thumb" ? 21 : 19, skin, 5);
  for (const l of lines) { ctx.beginPath(); ctx.moveTo(...l[0]); ctx.lineTo(...l[1]); ctx.lineWidth = kind === "thumb" ? 18 : 11; ctx.strokeStyle = skin; ctx.stroke(); }
  if (kind === "point") { ctx.beginPath(); ctx.moveTo(-4, -6); ctx.quadraticCurveTo(10, -4, 17, 4); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
  if (kind === "thumb") for (const o of [-6, 2, 10]) { ctx.beginPath(); ctx.moveTo(2, o); ctx.quadraticCurveTo(18, o - 2, 24, o + 2); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
  if (kind === "fist") for (const o of [-3, 6]) { ctx.beginPath(); ctx.moveTo(12, o); ctx.lineTo(21, o + 1); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); }
  ctx.restore();
}

function drawArm(ctx, S, H, side, st, pose, kind) {
  const far = Math.hypot(H[0] - S[0], H[1] - S[1]), up = 88, low = 84, d = Math.min(far, up + low - 1), a = Math.atan2(H[1] - S[1], H[0] - S[0]);
  const out = Math.acos(U.clamp((up * up + d * d - low * low) / (2 * up * d), -1, 1)), high = H[1] < S[1] + 80 && !pose.elbow, bend = (high ? -1 : 1) * (side > 0 ? -1 : 1) * (pose.elbow ? 1 : 1);
  const E = [S[0] + Math.cos(a + out * bend) * up, S[1] + Math.sin(a + out * bend) * up], h = [S[0] + Math.cos(a) * d, S[1] + Math.sin(a) * d], f = Math.atan2(h[1] - E[1], h[0] - E[0]);
  const long = ["suit", "hoodie", "bunny", "shirt"].includes(st.outfit), rolled = st.outfit === "shirt", skin = st.outfit === "bunny" ? "#E9EDF0" : st.skin, cloth = st.outfit === "suit" ? st.robe : st.shirt;
  const wrist = [h[0] - Math.cos(f) * 14, h[1] - Math.sin(f) * 14], mid = [E[0] + (h[0] - E[0]) * 0.28, E[1] + (h[1] - E[1]) * 0.28];
  const line = (from, to, k = 0) => [from, [from[0] + (E[0] - from[0]) * 0.92, from[1] + (E[1] - from[1]) * 0.92], E, [E[0] + (to[0] - E[0]) * 0.1, E[1] + (to[1] - E[1]) * 0.1], to];
  drawHand(ctx, h[0], h[1], f, kind, skin, side);
  tube(ctx, line(S, wrist), long && !rolled ? cloth : st.skin, long && !rolled ? 36 : 25);
  if (!long) tube(ctx, [S, [S[0] + (E[0] - S[0]) * 0.62, S[1] + (E[1] - S[1]) * 0.62]], cloth, 40);
  if (rolled) { tube(ctx, [S, E, mid], cloth, 38); curve(ctx, [[mid[0] - Math.sin(f) * 21, mid[1] + Math.cos(f) * 21], [mid[0] + Math.sin(f) * 21, mid[1] - Math.cos(f) * 21]], INK, 12); curve(ctx, [[mid[0] - Math.sin(f) * 19, mid[1] + Math.cos(f) * 19], [mid[0] + Math.sin(f) * 19, mid[1] - Math.cos(f) * 19]], darker(cloth, 1.1), 7); }
  if (st.outfit === "bunny" || st.outfit === "suit" || st.outfit === "hoodie") curve(ctx, [[wrist[0] - Math.sin(f) * 17, wrist[1] + Math.cos(f) * 17], [wrist[0] + Math.sin(f) * 17, wrist[1] - Math.cos(f) * 17]], INK, 4);
  return { h, f };
}

function drawLegs(ctx, st, p) {
  const bunny = st.outfit === "bunny", dress = st.outfit === "dress", shorts = st.bottoms === "shorts" || dress, col = bunny ? st.shirt : st.shorts, hip = -188 + p.crouch * 60, shoe = bunny ? "#DDE3E6" : st.shoes || "#F1EADB", walk = p.step !== 0;
  for (const side of [-1, 1]) {
    const ph = p.step * Math.PI * 2 + (side > 0 ? Math.PI : 0), dir = p.turn < 0 ? -1 : 1;
    const foot = p.sit ? [side * 46 + 26, -8] : walk ? [side * 20 + Math.cos(ph) * 62 * dir, -Math.max(0, Math.sin(ph)) * 38] : [side * 42, 0];
    const top = [side * 32 + p.hipX, hip + 10], knee = p.sit ? [side * 62 + 30, hip + 16] : [(top[0] + foot[0]) / 2 + (walk ? dir * (8 + Math.max(0, Math.sin(ph)) * 30) : side * (4 + p.crouch * 34)), (top[1] + foot[1]) / 2 - (walk ? Math.max(0, Math.sin(ph)) * 10 : 0)], ankle = [foot[0], foot[1] - 20];
    const toe = p.turn > 0.3 || (walk && dir > 0) ? 1 : p.turn < -0.3 || walk ? -1 : side;
    const line = [top, [(top[0] + knee[0]) / 2, (top[1] + knee[1]) / 2], knee, [(ankle[0] + knee[0]) / 2, (ankle[1] + knee[1]) / 2], ankle];
    tube(ctx, line, shorts ? st.skin : col, shorts ? 28 : 40);
    if (shorts && !dress) tube(ctx, [top, [(top[0] + knee[0]) / 2, (top[1] + knee[1]) / 2], knee], col, 46);
    ctx.beginPath(); ctx.moveTo(foot[0] - toe * 24, foot[1]); ctx.quadraticCurveTo(foot[0] - toe * 28, foot[1] - 30, foot[0] - toe * 2, foot[1] - 30); ctx.quadraticCurveTo(foot[0] + toe * 40, foot[1] - 28, foot[0] + toe * 46, foot[1] - 4); ctx.lineTo(foot[0] + toe * 44, foot[1]); ctx.closePath(); inked(ctx, shoe, 5);
    curve(ctx, [[foot[0] - toe * 24, foot[1] - 5], [foot[0] + toe * 44, foot[1] - 5]], darker(shoe.length === 7 ? shoe : "#DDDDDD", 0.7), 4);
  }
}

function drawTorso(ctx, st, p) {
  const b = { slim: 0.88, regular: 1, broad: 1.13 }[st.build] || 1, sh = -334, hip = -176, k = p.turn * 13, col = st.outfit === "suit" ? st.robe : st.shirt, w = 66 * b;
  const body = st.outfit === "dress" ? [[-w + 6, sh], [0, sh - 12], [w - 6, sh], [w - 4, -262], [w + 34, -122], [0, -112], [-w - 34, -122], [-w + 4, -262]] : [[-w + 4, sh + 2], [0, sh - 14], [w - 4, sh + 2], [w + 8, -258], [w + 4, hip + 12], [0, hip + 20], [-w - 4, hip + 12], [-w - 8, -258]];
  shapePath(ctx, body); inked(ctx, col, 6);
  ctx.save(); shapePath(ctx, body); ctx.clip();
  ctx.fillStyle = "rgba(60,30,40,0.13)"; ctx.beginPath(); ctx.ellipse(-58 * b, -240, 46, 170, 0.1, 0, 7); ctx.fill();
  if (st.outfit === "shirt") {
    ctx.beginPath(); ctx.moveTo(k * 1.4 - 24, sh - 14); ctx.lineTo(k * 1.4, sh + 34); ctx.lineTo(k * 1.4 + 24, sh - 14); inked(ctx, "#F6F0E2", 4);
    curve(ctx, [[k * 1.5, sh + 32], [k * 1.8, -250], [k * 1.5, hip + 20]], darker(col, 0.62), 3.5);
    for (const y of [-272, -234, -198]) blob(ctx, k * 1.7 + 8, y, 4, 4, "#F6F0E2", 2);
    ctx.beginPath(); ctx.roundRect(k + 24, -288, 32, 36, 5); inked(ctx, darker(col, 0.94), 3.5); curve(ctx, [[k + 24, -279], [k + 56, -279]], INK, 3);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * 1.4 + s * 4, sh + 38); ctx.lineTo(k * 1.4 + s * 42, sh + 14); ctx.lineTo(k * 1.4 + s * 30, sh - 20); ctx.lineTo(k * 1.4 + s * 16, sh - 12); ctx.closePath(); inked(ctx, darker(col, 1.08), 4); }
  } else if (st.outfit === "suit") {
    ctx.beginPath(); ctx.moveTo(k - 30, sh - 14); ctx.lineTo(k, -236); ctx.lineTo(k + 30, sh - 14); inked(ctx, "#F4F2EC", 4);
    ctx.beginPath(); ctx.moveTo(k - 9, sh - 6); ctx.lineTo(k + 9, sh - 6); ctx.lineTo(k + 11, -262); ctx.lineTo(k, -244); ctx.lineTo(k - 11, -262); ctx.closePath(); inked(ctx, st.trim || "#B23A3A", 3);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k + s * 30, sh - 16); ctx.lineTo(k + s * 54, sh + 26); ctx.lineTo(k + s * 38, sh + 40); ctx.lineTo(k + s * 2, -232); ctx.closePath(); inked(ctx, darker(col, 0.82), 4); }
  } else if (st.outfit === "bunny") {
    curve(ctx, [[k * 1.4, sh], [k * 1.6, -250], [k * 1.4, hip + 20]], "#9AA7AE", 4); ctx.fillStyle = st.trim || "#3D7AB8"; ctx.fillRect(k + 22, -290, 34, 20); ctx.lineWidth = 3; ctx.strokeRect(k + 22, -290, 34, 20);
    curve(ctx, [[-90, -196], [0, -188], [90, -196]], "#9AA7AE", 4);
  } else if (st.outfit === "hoodie") { ctx.beginPath(); ctx.roundRect(k - 42, -236, 84, 44, 14); inked(ctx, darker(col, 0.92), 4); } else blob(ctx, k * 1.3, sh - 6, 27, 14, st.skin, 4);
  if (st.print) say(ctx, st.print, k, -282, { size: 30, width: 104, height: 70, min: 12, align: "center", fam: BIG, color: "#fff", boil: 0 });
  ctx.restore(); shapePath(ctx, body); inked(ctx, null, 6);
}

function drawHead(ctx, st, p, mouth, t) {
  const T = p.turn, N = p.nod, fx = T * 30, fy = N * 15, hair = st.hair, bunny = st.outfit === "bunny", R = 74;
  ctx.save(); ctx.translate(p.hipX * 0.3 + p.lean * 120, -412 + N * 7); ctx.rotate(p.tilt);
  tube(ctx, [[-p.lean * 60, 92], [0, 56]], st.skin, 38);
  const hs = st.hairStyle;
  // Hair behind the head.
  if (!bunny) {
    if (hs === "ponytail") { const sw = Math.sin(t * 3) * 6; shapePath(ctx, [[-T * 40 - 40, -62], [-T * 60 - 86, -62], [-T * 60 - 118 + sw, 10], [-T * 60 - 104 + sw * 2, 78], [-T * 50 - 78, 40], [-T * 48 - 50, -10]]); inked(ctx, hair, 5); }
    if (hs === "bun") blob(ctx, -T * 26, -96, 32, 30, hair, 5);
    if (hs === "long") { shapePath(ctx, [[-80, -40], [0, -92], [80, -40], [88, 60], [40, 84], [-40, 84], [-88, 60]]); inked(ctx, hair, 5); }
  }
  // Ears, the near one bigger.
  if (!bunny) for (const s of [-1, 1]) { const x = s * (R + 1) - T * 26; if (s * T < 0.55) { blob(ctx, x, 6 + fy * 0.4, 14, 18, st.skin, 5); curve(ctx, [[x - s * 3, -1 + fy * 0.4], [x + s * 5, 6 + fy * 0.4], [x - s * 1, 14 + fy * 0.4]], darker(st.skin, 0.72), 3); } }
  const skull = [[-R + 4, -34], [-52, -76], [0, -86], [52, -76], [R - 4, -34], [R + 2, 14], [58, 60], [22, 80], [-22, 80], [-58, 60], [-R - 2, 14]];
  shapePath(ctx, skull); inked(ctx, st.skin, 6);
  ctx.save(); shapePath(ctx, skull); ctx.clip(); ctx.fillStyle = "rgba(120,40,30,0.13)"; ctx.beginPath(); ctx.ellipse(-R + 2, 14, 30, 90, 0, 0, 7); ctx.fill();
  if (p.cheek > 0.05) for (const s of [-1, 1]) { ctx.fillStyle = `rgba(228,96,84,${0.36 * Math.min(1, p.cheek)})`; ctx.beginPath(); ctx.ellipse(fx + s * 47, 26 + fy, 17, 11, 0, 0, 7); ctx.fill(); }
  const fh = st.facialHair;
  if (fh === "trimmed" || fh === "beard") { // Beard, with room left for the mouth to work.
    const deep = fh === "beard" ? 26 : 0;
    shapePath(ctx, [[-R - 14, 4], [-R + 12 + fx * 0.4, 10], [fx - 44, 32 + fy], [fx - 22, 18 + fy], [fx, 22 + fy], [fx + 22, 18 + fy], [fx + 44, 32 + fy], [R - 12 + fx * 0.4, 10], [R + 14, 4], [R + 6, 60], [40, 100 + deep], [-40, 100 + deep], [-R - 6, 60]]); inked(ctx, hair, 4.5);
  } else if (fh === "stubble") { ctx.fillStyle = "rgba(50,40,40,0.2)"; shapePath(ctx, [[-R, 20], [fx - 30, 24 + fy], [fx + 30, 24 + fy], [R, 20], [50, 90], [-50, 90]]); ctx.fill(); }
  ctx.restore();
  if (fh === "beard") { shapePath(ctx, [[-58, 52], [-40, 98], [0, 116], [40, 98], [58, 52], [20, 80], [-20, 80]]); inked(ctx, hair, 5); }
  shapePath(ctx, skull); if (fh !== "beard") inked(ctx, null, 6);
  // Mouth.
  const mx = fx * 1.06, my = 45 + fy, talk = mouth.on, open = Math.max(talk ? mouth.open : 0, p.gape || 0), wide = talk ? 13 + 15 * mouth.wide - 6 * mouth.round : 22, sm = p.smile;
  if (open > 0.1) {
    const h = 5 + open * 25, up = sm * 7;
    shapePath(ctx, [[mx - wide - 3, my - up], [mx - wide * 0.5, my - 6 + up * 0.3], [mx, my - 5 + up * 0.4], [mx + wide * 0.5, my - 6 + up * 0.3], [mx + wide + 3, my - up], [mx + wide * 0.72, my + h * 0.75], [mx, my + h], [mx - wide * 0.72, my + h * 0.75]]);
    inked(ctx, "#4A1B1E", 0); ctx.save(); ctx.clip();
    ctx.fillStyle = "#E26D6D"; ctx.beginPath(); ctx.ellipse(mx, my + h * 0.98, wide * 0.72, h * 0.42, 0, 0, 7); ctx.fill();
    if (mouth.round < 0.5) { ctx.fillStyle = "#FFFDF6"; ctx.fillRect(mx - wide * 0.8, my - 9, wide * 1.6, 10 + open * 3); }
    ctx.restore(); inked(ctx, null, 5);
  } else curve(ctx, [[mx - 23, my - sm * 9], [mx - 9, my + sm * 6], [mx + 9, my + sm * 6], [mx + 23, my - sm * 9]], INK, 5.5);
  if (fh === "mustache" || fh === "beard" || fh === "trimmed") { shapePath(ctx, [[mx - 34, my - 4 - sm * 4], [mx - 16, my - 20], [mx, my - 15], [mx + 16, my - 20], [mx + 34, my - 4 - sm * 4], [mx, my - 8]]); inked(ctx, fh === "mustache" ? hair : darker(hair, 0.9), 3.5); }
  // Eyes: whites, pupils and lids.
  const gap = 29 * (1 - Math.abs(T) * 0.16);
  for (const s of [-1, 1]) {
    const near = 1 - Math.max(0, s * T) * 0.32, x = fx * 1.15 + s * gap, y = -8 + fy, rx = (17 + p.wide * 5) * near, ry = 21 + p.wide * 7, lid = U.clamp(p.lid + (p.browSkew ? (s > 0 ? -0.1 : 0.12) * p.browSkew : 0));
    if (lid > 0.9) curve(ctx, [[x - rx, y + 2], [x, y + 10], [x + rx, y + 2]], INK, 5.5);
    else {
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); inked(ctx, "#fff", 0); ctx.save(); ctx.clip();
      const px = x + p.look[0] * rx * 0.48, py = y + p.look[1] * ry * 0.42 + lid * 3, pr = 9.5 - p.wide * 3;
      blob(ctx, px, py, pr, pr * 1.12, INK, 0); blob(ctx, px - 3, py - 4, 3, 3, "#fff", 0);
      ctx.fillStyle = darker(st.skin, 0.9); ctx.fillRect(x - rx - 4, y - ry - 6, rx * 2 + 8, 6 + ry * 2 * lid); ctx.fillStyle = INK; ctx.fillRect(x - rx - 4, y - ry + ry * 2 * lid - 2, rx * 2 + 8, 5);
      ctx.restore(); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); inked(ctx, null, 4.5);
    }
  }
  // Nose.
  shapePath(ctx, [[fx * 1.45 - 9, 8 + fy], [fx * 1.45 - 13, 22 + fy], [fx * 1.45, 28 + fy], [fx * 1.45 + 13, 22 + fy], [fx * 1.45 + 9, 8 + fy], [fx * 1.45, 4 + fy]]); inked(ctx, darker(st.skin, 0.93), 0);
  curve(ctx, T > 0.2 ? [[fx * 1.45 + 5, 4 + fy], [fx * 1.45 + 15, 22 + fy], [fx * 1.45 - 4, 28 + fy]] : T < -0.2 ? [[fx * 1.45 - 5, 4 + fy], [fx * 1.45 - 15, 22 + fy], [fx * 1.45 + 4, 28 + fy]] : [[fx - 12, 21 + fy], [fx, 29 + fy], [fx + 12, 21 + fy]], INK, 4.5);
  if (st.glasses && st.glasses !== "none") {
    const dark = st.glasses === "sun";
    for (const s of [-1, 1]) { const x = fx * 1.15 + s * gap; blob(ctx, x, -6 + fy, 24, dark ? 20 : 25, dark ? "rgba(30,26,34,0.88)" : "rgba(210,235,245,0.18)", 5); if (dark) curve(ctx, [[x - 12, -14 + fy], [x - 2, -2 + fy]], "rgba(255,255,255,0.55)", 4); }
    curve(ctx, [[fx * 1.15 - gap + 23, -8 + fy], [fx * 1.15, -13 + fy], [fx * 1.15 + gap - 23, -8 + fy]], INK, 5);
  }
  // Hair and hats in front.
  if (bunny) {
    ctx.beginPath(); ctx.moveTo(-84, 88); ctx.quadraticCurveTo(-104, -98, 0, -108); ctx.quadraticCurveTo(104, -98, 84, 88); ctx.lineTo(56, 84); ctx.quadraticCurveTo(76 + fx * 0.3, -46 + fy * 0.6, fx * 0.7, -54 + fy * 0.6); ctx.quadraticCurveTo(-76 + fx * 0.3, -46 + fy * 0.6, -56, 84); ctx.closePath(); inked(ctx, st.shirt, 6);
    if (st.mask) { shapePath(ctx, [[fx - 50, 14 + fy], [fx, 4 + fy], [fx + 50, 14 + fy], [fx + 46, 62 + fy], [fx, 78 + fy], [fx - 46, 62 + fy]]); inked(ctx, "#BFDCE8", 5); for (const y of [30, 46]) curve(ctx, [[fx - 38, y + fy], [fx, y + 5 + fy], [fx + 38, y + fy]], "#86AEBF", 3); }
  } else if (st.headwear === "cap") {
    const c = st.headwearColor || "#2F6B5E", y = -47 + fy * 0.5;
    for (const s of [-1, 1]) if (s * T < 0.4) { shapePath(ctx, [[s * 70 - T * 14, y - 6], [s * 78 - T * 18, y + 18], [s * 66 - T * 14, y + 24], [s * 58 - T * 10, y]]); inked(ctx, hair, 4); }
    shapePath(ctx, [[-80, y + 6], [-78, y - 44], [-38, y - 76], [T * 6, y - 82], [38, y - 76], [78, y - 44], [80, y + 6], [30, y + 2], [-30, y + 2]]); inked(ctx, c, 6);
    curve(ctx, [[T * 22 - 3, y - 76], [T * 34, y - 44], [T * 38, y - 8]], darker(c, 0.7), 4); blob(ctx, T * 6, y - 76, 9, 6, darker(c, 1.15), 4);
    if (st.badge !== false) { blob(ctx, T * 40, y - 34, 18, 15, "#F2B84B", 4); }
    ctx.beginPath(); const bx = T * 58, bw = 80 - Math.abs(T) * 4; ctx.moveTo(bx - bw, y + 6); ctx.quadraticCurveTo(bx, y - 24, bx + bw, y + 6); ctx.quadraticCurveTo(bx + bw * 0.7 + T * 16, y + 24, bx + T * 10, y + 22); ctx.quadraticCurveTo(bx - bw * 0.7 + T * 16, y + 24, bx - bw, y + 6); ctx.closePath(); inked(ctx, darker(c, 0.86), 6);
  } else if (hs !== "bald") {
    const top = { quiff: [[-84, 2], [-90, -58], [-50, -104], [20, -118], [72, -98], [90, -50], [84, 2], [66, -30], [44 + fx * 0.4, -56], [-10 + fx * 0.5, -50], [-50 + fx * 0.3, -62], [-68, -26]] }[hs] || [[-84, 6], [-90, -50], [-54, -98], [0, -106], [54, -98], [90, -50], [84, 6], [68, -26], [50 + fx * 0.4, -52], [fx * 0.6, -60], [-50 + fx * 0.4, -52], [-68, -26]];
    shapePath(ctx, top); inked(ctx, hair, 6); curve(ctx, [[-40 + fx * 0.3, -84], [-6 + fx * 0.4, -92], [26 + fx * 0.3, -88]], darker(hair, 1.35), 5);
  }
  // Brows go on last, over the brim of a cap, because they do most of the acting.
  const capped = st.headwear === "cap";
  for (const s of [-1, 1]) {
    const near = 1 - Math.max(0, s * T) * 0.32, x = fx * 1.15 + s * gap, by = -8 + fy - (21 + p.wide * 7) - (capped ? 6 : 9) - (p.brow + (s > 0 ? 1 : -0.6) * p.browSkew * 0.6) * 11, inner = -p.browIn * 11 + (p.brow < 0 ? -p.brow * 12 : 0), line = [[x - s * 17 * near, by + inner], [x, by - 5 + inner * 0.3], [x + s * 19 * near, by + 3 - inner * 0.2]];
    curve(ctx, line, hs === "bald" || bunny || capped ? INK : darker(hair, 0.75), 9);
  }
  if (p.sweat > 0.3) for (const [x, y, d] of [[-70, -36, 0], [78, -22, 0.5]]) { const q = (t * 0.7 + d) % 1; shapePath(ctx, [[x, y - 12 + q * 34], [x + 8, y + 4 + q * 34], [x, y + 11 + q * 34], [x - 8, y + 4 + q * 34]]); inked(ctx, "#8FD0EC", 3); }
  ctx.restore();
}

// Things a puppet can hold, drawn at the hand.
const HELD = {
  tray: (c) => { c.beginPath(); c.ellipse(0, -14, 92, 15, 0, 0, 7); inked(c, "#C9D3D6", 5); c.beginPath(); c.ellipse(0, -18, 74, 9, 0, 0, 7); inked(c, "#E6ECEC", 0); },
  strap: (c, t) => { curve(c, [[0, 0], [26, 46], [4, 96 + 6 * Math.sin(t * 3)], [34, 130]], INK, 17); curve(c, [[0, 0], [26, 46], [4, 96 + 6 * Math.sin(t * 3)], [34, 130]], "#F2B84B", 9); },
  list: (c) => { c.save(); c.rotate(-0.06); c.beginPath(); c.roundRect(-40, -92, 80, 112, 4); inked(c, "#FBF8F0", 5); for (let i = 0; i < 3; i++) { curve(c, [[-8, -66 + i * 28], [28, -66 + i * 28]], "#8F8A80", 4); curve(c, [[-30, -68 + i * 28], [-24, -60 + i * 28], [-14, -78 + i * 28]], "#4E9A57", 5); } c.restore(); },
  mug: (c) => { c.beginPath(); c.roundRect(-20, -36, 40, 46, 7); inked(c, "#F6F0E2", 5); c.beginPath(); c.arc(24, -14, 13, -1.4, 1.4); inked(c, null, 7); },
  clipboard: (c) => { c.save(); c.rotate(-0.08); c.beginPath(); c.roundRect(-52, -92, 104, 128, 8); inked(c, "#A8794E", 5); c.fillStyle = "#FBF8F0"; c.fillRect(-42, -78, 84, 104); c.lineWidth = 3; c.strokeRect(-42, -78, 84, 104); for (let i = 0; i < 4; i++) { curve(c, [[-16, -60 + i * 22], [32, -60 + i * 22]], "#A9B4B0", 5); curve(c, [[-34, -62 + i * 22], [-29, -56 + i * 22], [-21, -68 + i * 22]], "#4E9A57", 5); } c.beginPath(); c.roundRect(-20, -100, 40, 16, 5); inked(c, "#CBD6D8", 4); c.restore(); },
  handset: (c) => { c.save(); c.rotate(1.25); c.beginPath(); c.roundRect(-46, -9, 92, 18, 9); inked(c, "#C8321E", 5); for (const x of [-38, 38]) { c.beginPath(); c.roundRect(x - 14, -2, 28, 22, 8); inked(c, "#C8321E", 5); } c.restore(); },
  stamp: (c) => { c.beginPath(); c.roundRect(-26, 20, 52, 16, 4); inked(c, "#C8321E", 5); c.beginPath(); c.roundRect(-9, -8, 18, 30, 5); inked(c, "#8E5B3A", 5); blob(c, 0, -14, 16, 14, "#8E5B3A", 5); },
  cloth: (c, t) => { shapePath(c, [[-34, -6], [0, -14], [36, -4], [40, 18 + 4 * Math.sin(t * 8)], [0, 12], [-38, 20]]); inked(c, "#F6F4EE", 5); },
  pan: (c) => { curve(c, [[0, 0], [62, -12]], INK, 19); curve(c, [[0, 0], [62, -12]], "#5b4a40", 10); blob(c, 104, -22, 46, 17, "#3A3431", 5, -0.15); },
  spanner: (c) => { curve(c, [[0, 14], [0, -50]], INK, 21); curve(c, [[0, 14], [0, -50]], "#CBD6D8", 12); c.beginPath(); c.arc(0, -64, 18, -1.1, 4.2); c.lineWidth = 17; c.strokeStyle = INK; c.stroke(); c.lineWidth = 9; c.strokeStyle = "#CBD6D8"; c.stroke(); },
  tag: (c) => { c.save(); c.rotate(0.1); c.beginPath(); c.roundRect(-26, 0, 52, 76, 6); inked(c, "#C8321E", 5); blob(c, 0, 13, 6, 6, "#fff", 3); c.fillStyle = "#fff"; c.fillRect(-17, 30, 34, 7); c.fillRect(-17, 44, 34, 7); c.restore(); },
  bolt: (c) => { c.fillStyle = "#F2B84B"; c.beginPath(); c.roundRect(-7, -22, 14, 46, 3); inked(c, "#D8D2C2", 4); c.beginPath(); c.roundRect(-16, -38, 32, 18, 4); inked(c, "#F2B84B", 4); },
  marker: (c) => { c.save(); c.rotate(0.5); c.beginPath(); c.roundRect(-6, -34, 12, 50, 5); inked(c, "#C8321E", 4); c.restore(); },
  ladder: (c) => { for (const x of [-26, 26]) { curve(c, [[x, -230], [x, 170]], INK, 17); curve(c, [[x, -230], [x, 170]], "#D8A24A", 9); } for (let i = 0; i < 8; i++) { curve(c, [[-26, -205 + i * 50], [26, -205 + i * 50]], INK, 13); curve(c, [[-26, -205 + i * 50], [26, -205 + i * 50]], "#D8A24A", 6); } },
};

function drawPuppet(ctx, st, p, mouth, t, held) {
  ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = INK;
  st = { shorts: "#4A5A6A", hair: "#2B211E", hairStyle: "short", robe: "#3F4A66", ...st };
  drawLegs(ctx, st, p);
  ctx.save(); ctx.translate(p.hipX, p.y + p.crouch * 60 + (p.step ? -Math.abs(Math.sin(p.step * Math.PI * 2)) * 9 : 0)); ctx.translate(0, -180); ctx.rotate(p.lean); ctx.translate(0, 180);
  const b = { slim: 0.88, regular: 1, broad: 1.13 }[st.build] || 1, S = [[-58 * b, -316], [58 * b, -316]], front = p.hands.map((h, i) => (Math.abs(h[0]) < 80 && h[1] < -200) || (i ? p.turn < 0.35 : p.turn > -0.35) || h[1] < -380);
  const arm = (i) => { const a = drawArm(ctx, S[i], p.hands[i], i ? 1 : -1, st, p, p.grip[i]); for (const h of held || []) if ((h.hand ?? 1) === i) { ctx.save(); ctx.translate(a.h[0], a.h[1]); if (HELD[h.what]) HELD[h.what](ctx, t); else throw new Error(`a puppet cannot hold ${h.what}`); ctx.restore(); if (h.what !== "cloth") drawHand(ctx, a.h[0], a.h[1], a.f, "fist", st.outfit === "bunny" ? "#E9EDF0" : st.skin, i ? 1 : -1); } };
  const face = (i) => p.hands[i][1] < -368 && Math.abs(p.hands[i][0]) < 130; // Hands on the face go over the head.
  for (const i of [0, 1]) if (!front[i]) arm(i);
  drawTorso(ctx, st, p);
  for (const i of [0, 1]) if (front[i] && !face(i)) arm(i);
  drawHead(ctx, st, p, mouth, t);
  for (const i of [0, 1]) if (front[i] && face(i)) arm(i);
  ctx.restore();
}

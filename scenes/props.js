// Things that turn up in episodes, each drawn around its own origin. Called as PROPS[name](scene, item, startTime, seed).
const HOST = { skin: "#E3A77C", hair: "#A8642E", hairStyle: "short", facialHair: "trimmed", headwear: "cap", headwearColor: "#2F6B5E", outfit: "shirt", shirt: "#E0B04A", bottoms: "pants", shorts: "#4A5A6A", build: "broad" };
const CAST = {
  host: HOST,
  engineer: { skin: "#C98A62", hair: "#2B211E", hairStyle: "short", glasses: "round", outfit: "shirt", shirt: "#8FB3C9", bottoms: "pants", shorts: "#3E4656" },
  technician: { skin: "#8D5A3B", hair: "#1E1713", hairStyle: "bun", outfit: "hoodie", shirt: "#F3F0E8", bottoms: "pants", shorts: "#E5E0D2", build: "regular" },
  manager: { skin: "#E8B894", hair: "#8C8C8C", hairStyle: "short", outfit: "suit", robe: "#3F4A66", trim: "#C8452F", bottoms: "pants", shorts: "#2F3850", build: "broad" },
  pilot: { skin: "#C98A62", hair: "#4A2E1E", hairStyle: "quiff", glasses: "sun", facialHair: "mustache", outfit: "shirt", shirt: "#6E7F45", bottoms: "pants", shorts: "#4B5733", build: "broad" },
  electrician: { skin: "#E3A77C", hair: "#C9803F", hairStyle: "ponytail", outfit: "tee", shirt: "#F28A3A", bottoms: "pants", shorts: "#3A4C63" },
  // The clean room crew. Nobody here is a real person.
  lead: { outfit: "bunny", shirt: "#F4F6F7", skin: "#C98A62", glasses: "round", trim: "#3D7AB8", hair: "#2B211E" },
  supervisor: { outfit: "bunny", shirt: "#F4F6F7", skin: "#E8B894", trim: "#F2B84B", hair: "#8C5A2B", build: "broad", facialHair: "mustache" },
  techa: { outfit: "bunny", shirt: "#F4F6F7", skin: "#8D5A3B", trim: "#5B8E5A", hair: "#1E1713" },
  techb: { outfit: "bunny", shirt: "#F4F6F7", skin: "#F0C4A0", trim: "#5B8E5A", hair: "#B5532E", build: "slim" },
  inspector: { outfit: "bunny", shirt: "#F4F6F7", skin: "#B97A52", trim: "#C8321E", hair: "#2B211E", build: "regular" },
  rep: { skin: "#E8B894", hair: "#8C8C8C", hairStyle: "short", outfit: "suit", robe: "#6B7280", trim: "#3D7AB8", shorts: "#565D6B", bottoms: "pants" },
  official: { skin: "#8D5A3B", hair: "#1E1713", hairStyle: "bun", glasses: "round", outfit: "suit", robe: "#2F4A3C", shirt: "#F4F6F7" },
  other: { skin: "#D99A6C", hair: "#4A2E1E", hairStyle: "quiff", outfit: "shirt", shirt: "#D98A5E", bottoms: "pants", shorts: "#3E4656" },
  // Tommy's invented mates and family. See docs/tommy.md.
  wombat: { skin: "#D99A6C", hair: "#6B4A2B", hairStyle: "short", facialHair: "beard", outfit: "tee", shirt: "#7A5BA6", bottoms: "shorts", shorts: "#4A5A6A", build: "broad" },
  sharelle: { skin: "#E8B48E", hair: "#B5532E", hairStyle: "ponytail", outfit: "dress", shirt: "#FBF4E4", robe: "#FBF4E4", trim: "#8FB3C9" },
  glenn: { skin: "#F0C4A0", hair: "#D8B26A", hairStyle: "short", glasses: "round", outfit: "shirt", shirt: "#A9CDB4", bottoms: "pants", shorts: "#8A7A62" },
  darryl: { skin: "#D08E64", hair: "#3A2A20", hairStyle: "quiff", facialHair: "stubble", glasses: "sun", outfit: "shirt", shirt: "#E8718D", bottoms: "shorts", shorts: "#EADFC8" },
  bev: { skin: "#EBC0A0", hair: "#CFC8C0", hairStyle: "bun", glasses: "round", outfit: "dress", shirt: "#8E6BB0", robe: "#8E6BB0", trim: "#F3E2A9" },
  neighbour: { skin: "#B97A52", hair: "#3A2C24", hairStyle: "short", outfit: "tee", shirt: "#9CB7D6", bottoms: "pants", shorts: "#9CB7D6", build: "regular" },
};
const shade = (o = 0.16, gap = 9) => ({ color: `rgba(30,20,12,${o})`, gap });
const over = (s, it, key, dur = 0.8) => (it[key] === undefined ? 0 : soft((s.t - s.time(it[key])) / dur)); // 0 until the moment `key`, then up to 1.

const PROPS = {
  person({ ctx, t, mouth }, it, at, seed) {
    Ch.person(ctx, { x: 0, y: 0, s: 1, pose: it.pose || "stand", style: { ...CAST[it.who || "engineer"], ...it.style }, gesture: it.gesture, eyes: U.noise1(t * 1.3, seed) > 0.6 ? "closed" : it.eyes || "normal", brows: it.brows || "neutral", mouth: it.mouth || "smile", look: it.look || 0, lookY: it.lookY || 0, headRot: 0.05 * U.noise1(t * 1.6, seed) });
  },
  capsule({ ctx }, it, at, seed) {
    G.poly(ctx, [[-46, -62], [46, -62], [112, 10], [-112, 10]], { fill: "#E9E2D2", lw: 6, seed, hatch: shade(0.2) });
    G.shape(ctx, [[-122, 8], [122, 8], [96, 46], [46, 72], [0, 80], [-46, 72], [-96, 46]], { fill: C.brown, lw: 6, seed: seed + 1, hatch: shade(0.3, 8) });
    if (it.face) { for (const k of [-24, 24]) G.ellipse(ctx, k, -28, 7, 9, { fill: C.ink, lw: 1, seed: seed + 2 }); G.line(ctx, it.face === "sad" ? [[-14, -2], [0, -10], [14, -2]] : [[-14, -10], [0, -2], [14, -10]], { lw: 5, seed: seed + 3 }); }
  },
  flames({ ctx, t }, it, at, seed) { for (let i = 0; i < 6; i++) { const a = -1.57 + (i - 2.5) * 0.16, l = 240 + 90 * U.noise1(t * 14, i), x = (i - 2.5) * 36; G.line(ctx, [[x, -30], [x + Math.cos(a) * l, Math.sin(a) * l]], { color: i % 2 ? "#F2A23A" : "#E4572E", lw: 20, seed: seed + i }); } },
  helicopter({ ctx, t }, it, at, seed) {
    ctx.rotate(0.04 * Math.sin(t * 1.7 + seed));
    if (it.hook) { G.line(ctx, [[20, 60], [22, 215]], { color: "#4b3c30", lw: 6, seed }); G.line(ctx, [[22, 215], [38, 240], [22, 256], [4, 240]], { color: "#4b3c30", lw: 9, seed: seed + 1 }); }
    const fill = tone(it.fill, "#C8452F");
    G.poly(ctx, [[60, -20], [250, -34], [262, -70], [284, -72], [276, 0], [60, 24]], { fill, lw: 6, seed: seed + 2 });
    G.ellipse(ctx, 0, 0, 105, 62, { fill, lw: 6, seed: seed + 3, hatch: shade() });
    G.poly(ctx, [[-98, -4], [-70, -42], [-20, -48], [-18, 4]], { fill: "#CFE6EA", lw: 5, seed: seed + 4 });
    G.line(ctx, [[-70, 84], [80, 84]], { lw: 8, seed: seed + 5 }); G.line(ctx, [[-40, 56], [-46, 84]], { lw: 6, seed: seed + 6 }); G.line(ctx, [[44, 56], [50, 84]], { lw: 6, seed: seed + 7 }); G.line(ctx, [[0, -60], [0, -84]], { lw: 8, seed: seed + 8 });
    const r = 190 * Math.abs(Math.cos(t * 38 + seed)) + 30, keep = ctx.globalAlpha;
    ctx.globalAlpha = keep * 0.25; G.ellipse(ctx, 0, -86, 215, 11, { fill: "#5a5048", lw: 1, seed: seed + 9 }); ctx.globalAlpha = keep; G.line(ctx, [[-r, -86], [r, -86]], { lw: 7, seed: seed + 10 });
  },
  // A round first parachute, or a wing shaped one, with its lines meeting at the origin.
  chute({ ctx, t }, it, at, seed) {
    ctx.rotate(0.06 * Math.sin(t * 1.4 + seed));
    for (const x of [-140, -70, 0, 70, 140]) G.line(ctx, [[x, -210], [0, 0]], { lw: 3, seed: seed + x });
    G.shape(ctx, G.polyPts([[-165, -205], [-140, -290], [-70, -345], [0, -360], [70, -345], [140, -290], [165, -205], [95, -222], [50, -205], [0, -222], [-50, -205], [-95, -222]], 30), { fill: "#F28A3A", lw: 6, seed, hatch: shade() });
    G.poly(ctx, [[-50, -208], [-24, -350], [24, -350], [50, -208], [0, -222]], { fill: C.sheet, lw: 5, seed: seed + 1 });
  },
  wing({ ctx, t }, it, at, seed) {
    ctx.rotate(0.05 * Math.sin(t * 1.2 + seed));
    for (const x of [-240, -120, 0, 120, 240]) G.line(ctx, [[x, -250 - 30 * Math.cos(x / 170)], [0, 0]], { lw: 3, seed: seed + x });
    for (let i = 0; i < 6; i++) { const x = -270 + i * 90, a = (v) => -260 - 60 * Math.cos((v / 290) * 1.4); G.poly(ctx, [[x, a(x)], [x + 90, a(x + 90)], [x + 90, a(x + 90) - 74], [x, a(x) - 74]], { fill: i % 2 ? C.sheet : C.alert, lw: 5, seed: seed + i, hatch: i % 2 ? null : shade() }); }
  },
  // The part this kind of story turns on: a weight on a spring, and a contact at the far end.
  // `force` is a list of {at, to}: 0 is resting, 1 is a hard push down. `flipped` puts the contact on top.
  gswitch({ ctx, t, time }, it, at, seed) {
    let force = 0;
    for (const f of it.force || []) force = lerp(force, f.to, soft((t - time(f.at)) / (f.dur || 0.7)));
    const turned = it.flip_at === undefined ? (it.flipped ? 1 : 0) : clamp(ease.outBack(clamp((t - time(it.flip_at)) / 0.6), 1.2), 0, 1.2), up = turned > 0.5;
    const push = up ? 0 : force, touching = push > 0.93, lift = up ? 26 * (1 + 0.15 * force) : 0; // Upside down, the weight already rests on the bottom.
    ctx.save(); ctx.rotate(Math.PI * turned);
    G.rrect(ctx, -74, -200, 148, 400, 22, { fill: "#FBF8F0", lw: 8, seed });
    if (it.lip) G.rrect(ctx, -90, -214, 180, 34, 8, { fill: C.line, lw: 6, seed: seed + 9 });
    G.rrect(ctx, -74, 164, 148, 38, 8, { fill: touching ? C.gold : C.blue, lw: 7, seed: seed + 1 });
    const y = -140 + 178 * push - lift;
    G.line(ctx, springPoints(0, y + 92, 0, 164, 6, 40), { lw: 7, color: "#5a5048", seed: seed + 2, step: 60, amp: 0.6 });
    G.line(ctx, [[0, 164], [0, 134]], { lw: 12, color: touching ? C.gold : C.blue, seed: seed + 7 });
    G.rrect(ctx, -58, y, 116, 94, 10, { fill: C.dark, lw: 6, seed: seed + 3, hatch: { color: "rgba(255,255,255,0.12)", gap: 10 } });
    if (it.face !== false) { // The face stays the right way up, and is not enjoying this.
      ctx.save(); ctx.translate(0, y + 47); ctx.rotate(-Math.PI * turned);
      const sad = it.face === "sad" || (up && it.face !== "happy");
      for (const x of [-22, 22]) { G.ellipse(ctx, x, -10, 12, 14, { fill: "#fff", lw: 2, seed: seed + 4 }); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(x, -8 + (sad ? 5 : 0), 5.5, 0, 7); ctx.fill(); }
      G.line(ctx, sad ? [[-16, 28], [0, 20], [16, 28]] : [[-16, 20], [0, 29], [16, 20]], { color: "#fff", lw: 4, seed: seed + 5 });
      ctx.restore();
    }
    if (touching) for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; G.line(ctx, [[Math.cos(a) * 30, 150 + Math.sin(a) * 24], [Math.cos(a) * 58, 150 + Math.sin(a) * 46]], { color: C.gold, lw: 7, seed: seed + 20 + i }); }
    ctx.restore();
  },
  // A lamp that lights while a switch is closed. `on` and `off` are moments.
  lamp({ ctx, t, time }, it, at, seed) {
    const on = it.on !== undefined && t >= time(it.on) && !(it.off !== undefined && t >= time(it.off));
    if (on) G.rays(ctx, 0, -20, { n: 14, r0: 80, r1: 150, color: C.gold, lw: 9, seed });
    G.ellipse(ctx, 0, -24, 56, 60, { fill: on ? "#FFD84D" : "#DAD6CA", lw: 6, seed }); G.rrect(ctx, -26, 30, 52, 44, 8, { fill: C.line, lw: 6, seed: seed + 1, hatch: shade(0.25, 8) });
  },
  spacecraft(s, it, at, seed) {
    const { ctx } = s, open = over(s, it, "open_at", 1.4);
    for (const k of [-1, 1]) { G.poly(ctx, [[k * 95, -30], [k * 330, -58], [k * 330, 34], [k * 95, 30]], { fill: "#2F5D9B", lw: 6, seed: seed + k, hatch: { color: "rgba(255,255,255,0.25)", gap: 26, angle: 1.57 } }); }
    G.poly(ctx, [[-105, 0], [105, 0], [80, 80], [-80, 80]], { fill: C.gold, lw: 6, seed: seed + 3, hatch: { color: "rgba(150,80,10,0.35)", gap: 9 } });
    if (open > 0.05) { ctx.save(); ctx.globalAlpha *= open; for (let r = 0; r < 2; r++) for (let i = 0; i < 5 - r; i++) { const x = (i - (4 - r) / 2) * 38, y = -34 - r * 32; G.poly(ctx, Array.from({ length: 6 }, (_, k) => [x + 20 * Math.cos(k * 1.047 + 0.52), y + 20 * Math.sin(k * 1.047 + 0.52)]), { fill: ["#F2B84B", "#CBD6D8", "#8FB3C9", "#FBF8F0"][(i + r) % 4], lw: 4, seed: seed + 30 + i + r * 7, step: 12 }); } ctx.restore(); }
    ctx.save(); ctx.translate(-105, -4); ctx.rotate(-2.0 * open); G.poly(ctx, [[0, 0], [210, 0], [150, -62], [60, -62]], { fill: "#E9E2D2", lw: 6, seed: seed + 5, hatch: shade(0.2) }); ctx.restore();
  },
  // Little particles streaming from left to right.
  wind({ ctx, t }, it, at, seed) { const w = it.w || 1200, h = it.h || 500; for (let i = 0; i < 34; i++) { const u = (U.hash(i, seed) + (t - at) * (0.16 + 0.12 * U.hash(i, 3))) % 1, y = (U.hash(i, 5) - 0.5) * h + 14 * Math.sin(t * 2 + i); ctx.save(); ctx.globalAlpha *= Math.min(1, u * 6, (1 - u) * 6); G.line(ctx, [[u * w - 34, y], [u * w, y]], { color: "#F9C74F", lw: 4, seed: i, alpha: 0.5 }); G.ellipse(ctx, u * w, y, 8, 8, { fill: "#FFE08A", lw: 2, seed: i }); ctx.restore(); } },
  sun({ ctx, t }, it) { sun(ctx, 0, 0, 100, t, it.face !== false); },
  earth({ ctx }, it, at, seed) { G.ellipse(ctx, 0, 0, 100, 100, { fill: "#3F7FA6", lw: 6, seed, hatch: { color: "rgba(255,255,255,0.15)", gap: 10 } }); G.shape(ctx, [[-60, -50], [-10, -70], [10, -30], [-20, 0], [-10, 40], [-40, 60], [-60, 10]], { fill: C.green, lw: 4, seed: seed + 1 }); G.shape(ctx, [[30, -40], [70, -30], [75, 10], [45, 40], [30, 0]], { fill: C.green, lw: 4, seed: seed + 2 }); },
  battery({ ctx }, it, at, seed) { G.rrect(ctx, -90, -150, 180, 330, 22, { fill: C.green, lw: 7, seed, hatch: shade() }); G.rrect(ctx, -36, -188, 72, 38, 8, { fill: "#C9C2B4", lw: 6, seed: seed + 1 }); G.line(ctx, [[-32, -80], [32, -80]], { color: "#fff", lw: 16, seed: seed + 2 }); G.line(ctx, [[0, -112], [0, -48]], { color: "#fff", lw: 16, seed: seed + 3 }); G.line(ctx, [[-32, 110], [32, 110]], { color: "#fff", lw: 16, seed: seed + 4 }); },
  bomb({ ctx, t }, it, at, seed) { G.line(ctx, [[10, -130], [40, -200], [100, -190], [120, -225]], { lw: 8, color: "#5a5048", seed }); G.star(ctx, 124, -230, 26 + 8 * Math.sin(t * 20), { fill: C.gold, seed: seed + 1, rot: t * 4 }); G.ellipse(ctx, 0, 0, 135, 135, { fill: C.dark, lw: 7, seed: seed + 2, hatch: { color: "rgba(255,255,255,0.12)", gap: 10 } }); G.ellipse(ctx, -46, -50, 26, 18, { fill: "#8d8580", lw: 1, seed: seed + 3 }); },
  // Impact: dust, stones and a hole. `at` is the moment it hits.
  impact({ ctx, t }, it, at, seed) {
    const d = t - at;
    G.rays(ctx, 0, 0, { n: 22, r0: 190, r1: 190 + 900 * clamp(d * 5), color: "#6b4a2b", lw: 9, alpha: Math.exp(-d * 2.4) }); G.ellipse(ctx, 0, 22, 290, 62, { fill: "#8E6A3F", lw: 6, seed });
    ctx.save(); ctx.rotate(2.75); ctx.scale(1.5, 1.5); ctx.translate(0, 18); PROPS.capsule({ ctx }, {}, 0, seed + 1); ctx.restore();
    for (let i = 0; i < 26; i++) { const a = -Math.PI * (0.08 + 0.84 * U.hash(i, 7)), v = 500 + 800 * U.hash(i, 8), x = Math.cos(a) * v * d, y = Math.sin(a) * v * d + 900 * d * d; if (y < 150) G.ellipse(ctx, x, y, 12 + 18 * U.hash(i, 9), 10 + 14 * U.hash(i, 5), { fill: "#A97C47", lw: 4, seed: 300 + i }); }
    for (let i = 0; i < 9; i++) G.ellipse(ctx, (i - 4) * (110 + 70 * Math.min(d, 1.6)), -20 - 50 * d * (1 + (i % 3)), 100 + 60 * d, 74 + 40 * d, { fill: "#EBD7AE", stroke: "rgba(120,90,50,0.12)", lw: 2, seed: 330 + i, alpha: clamp(0.85 - d * 0.28) });
  },
  streaks({ ctx, t }, it, at, seed) { for (let i = 0; i < 9; i++) { const y = ((t * 1900 + i * 230) % 1500) - 750; G.line(ctx, [[-340 + i * 85, y], [-340 + i * 85, y - 130]], { color: "rgba(255,255,255,0.8)", lw: 6, seed: seed + i }); } },
  // A box on the end of a spinning arm. Spins up at `spin_at`.
  centrifuge({ ctx, t, time }, it, at, seed) {
    const d = it.spin_at === undefined ? 0 : Math.max(0, t - time(it.spin_at)), a = d < 2 ? d * d * 1.7 : 6.8 + (d - 2) * 6.8, k = 0.34; // Seen from slightly above, so the circle is squashed.
    G.ellipse(ctx, 0, 0, 400, 400 * k, { stroke: C.line, lw: 5, seed, second: false }); G.poly(ctx, [[-46, 10], [46, 10], [70, 170], [-70, 170]], { fill: C.steel, lw: 6, seed: seed + 1, hatch: shade() });
    const x = Math.cos(a) * 380, y = Math.sin(a) * 380 * k, box = () => { G.rrect(ctx, x - 62, y - 52, 124, 104, 12, { fill: C.gold, lw: 6, seed: seed + 3, hatch: shade() }); if (d > 0.8) for (let i = 1; i < 4; i++) { const b = a - i * 0.22; G.line(ctx, [[Math.cos(b) * 380, Math.sin(b) * 380 * k], [Math.cos(b - 0.12) * 380, Math.sin(b - 0.12) * 380 * k]], { color: C.muted, lw: 7, seed: seed + 9 + i, alpha: 0.7 - i * 0.17 }); } };
    if (y < 0) box();
    G.line(ctx, [[-x * 0.35, -y * 0.35], [x * 0.88, y * 0.88]], { lw: 26, seed: seed + 2 }); G.line(ctx, [[-x * 0.35, -y * 0.35], [x * 0.88, y * 0.88]], { lw: 14, color: C.steel, seed: seed + 2 }); G.ellipse(ctx, 0, 0, 52, 30, { fill: C.dark, lw: 6, seed: seed + 4 });
    if (y >= 0) box();
  },
  // A pile of paper that grows to `h` tall from the start to `dur` seconds later.
  papers({ ctx, t }, it, at, seed) { const n = Math.round((it.n || 22) * clamp((t - at) / (it.dur || 1.6))); for (let i = 0; i < n; i++) { const x = 14 * (U.hash(i, seed) - 0.5); G.poly(ctx, [[-170 + x, -i * 14], [150 + x, -i * 14 - 4], [190 + x, -i * 14 - 22], [-130 + x, -i * 14 - 18]], { fill: i % 5 === 4 ? "#F6E2A2" : C.sheet, lw: 4, seed: seed + i, step: 60 }); } },
  // A sheet of paper with a drawing or lines on it. `label` is its title.
  sheet({ ctx }, it, at, seed) { G.tornPaper(ctx, -150, -200, 300, 400, { fill: it.blueprint ? "#2F5D9B" : C.sheet, seed, tear: 2 }); const c = it.blueprint ? "#EAF2FF" : C.muted; if (it.label) say(ctx, it.label, 0, -186, { size: 40, width: 280, align: "center", color: c }); if (it.blueprint) { ctx.save(); ctx.translate(0, 24); if (it.flipped) ctx.rotate(Math.PI); G.rrect(ctx, -44, -110, 88, 220, 12, { stroke: c, lw: 5, seed }); G.rrect(ctx, -34, -80, 68, 52, 6, { stroke: c, lw: 5, seed: seed + 1 }); G.line(ctx, springPoints(0, -28, 0, 88, 5, 24), { color: c, lw: 4, seed: seed + 2, step: 50 }); G.line(ctx, [[-44, 92], [44, 92]], { color: c, lw: 9, seed: seed + 3 }); ctx.restore(); } else for (let i = 0; i < 7; i++) G.line(ctx, [[-115, -110 + i * 42], [115 - 60 * U.hash(i, seed), -110 + i * 42]], { color: C.line, lw: 7, seed: seed + i }); },
  glass({ ctx }, it, at, seed) { G.line(ctx, [[62, 62], [150, 150]], { lw: 34, seed }); G.line(ctx, [[66, 66], [148, 148]], { lw: 22, color: C.brown, seed }); G.ellipse(ctx, 0, 0, 86, 86, { fill: "rgba(200,230,240,0.35)", lw: 12, seed: seed + 1 }); },
  // Braking: the driver is thrown forward at `brake_at`.
  car(s, it, at, seed) {
    const { ctx, t } = s, b = over(s, it, "brake_at", 0.35), roll = it.brake_at === undefined ? t : Math.min(t, s.time(it.brake_at) + 0.25);
    ctx.rotate(0.05 * b); G.poly(ctx, [[-120, -120], [70, -120], [140, -36], [-170, -36]], { fill: "#CFE6EA", lw: 7, seed });
    ctx.save(); ctx.translate(-40 + 62 * b, -78); ctx.rotate(0.5 * b); G.ellipse(ctx, 0, 0, 26, 28, { fill: HOST.skin, lw: 5, seed: seed + 1 }); G.poly(ctx, [[-28, -8], [-22, -32], [18, -32], [24, -10], [50, -6]], { fill: HOST.headwearColor, lw: 5, seed: seed + 2, step: 14 }); G.ellipse(ctx, 12, 2, 4, 5, { fill: C.ink, lw: 1, seed }); if (b > 0.3) G.ellipse(ctx, 14, 15, 6, 8, { fill: C.ink, lw: 1, seed }); ctx.restore();
    G.poly(ctx, [[-240, -40], [240, -40], [262, 40], [-250, 40]], { fill: "#C8452F", lw: 7, seed: seed + 3, hatch: shade() });
    for (const x of [-140, 150]) { G.ellipse(ctx, x, 44, 50, 50, { fill: C.dark, lw: 6, seed: seed + 4 }); G.line(ctx, [[x + Math.cos(roll * 9) * 34, 44 + Math.sin(roll * 9) * 34], [x - Math.cos(roll * 9) * 34, 44 - Math.sin(roll * 9) * 34]], { color: C.line, lw: 7, seed: seed + 5 }); }
    if (b > 0.2) for (let i = 0; i < 3; i++) G.line(ctx, [[-300 - i * 60, 88], [-340 - i * 60, 88]], { lw: 8, color: C.muted, seed: seed + 8 + i });
  },
  alarm(s, it, at, seed) {
    const { ctx, t } = s, smoke = over(s, it, "smoke_at", 1), loud = over(s, it, "ring_at", 0.2);
    G.poly(ctx, [[-170, -40], [170, -40], [130, 40], [-130, 40]], { fill: C.sheet, lw: 7, seed, hatch: shade(0.08) }); for (let i = -2; i <= 2; i++) G.line(ctx, [[i * 44 - 12, 10], [i * 44 + 12, 10]], { lw: 7, seed: seed + i + 3 }); G.ellipse(ctx, 0, -16, 13, 13, { fill: loud > 0.5 && Math.sin(t * 22) > 0 ? "#FF5A3C" : C.muted, lw: 4, seed: seed + 9 });
    if (smoke > 0) for (let i = 0; i < 9; i++) { const u = (t * 0.45 + i / 9) % 1; G.ellipse(ctx, 26 * Math.sin(u * 7 + i), 420 - 370 * u, 26 + 46 * u, 22 + 34 * u, { fill: "#B9B4AB", stroke: "rgba(60,50,40,0.25)", lw: 3, seed: seed + 20 + i, alpha: 0.75 * smoke * (1 - u * 0.6) }); }
    if (loud > 0.5) for (const k of [-1, 1]) for (let i = 0; i < 3; i++) G.line(ctx, [[k * (200 + i * 36), -50 - i * 12], [k * (222 + i * 38), 0], [k * (200 + i * 36), 50 + i * 12]], { color: C.alert, lw: 9, seed: seed + 40 + i });
  },
  clock({ ctx, t }, it, at, seed) { G.ellipse(ctx, 0, 0, 130, 130, { fill: C.sheet, lw: 9, seed }); for (let i = 0; i < 12; i++) { const a = i * 0.5236; G.line(ctx, [[Math.cos(a) * 104, Math.sin(a) * 104], [Math.cos(a) * 118, Math.sin(a) * 118]], { lw: 6, seed: seed + i }); } const a = (t - at) * (it.rate || 3) - 1.57; G.line(ctx, [[0, 0], [Math.cos(a) * 92, Math.sin(a) * 92]], { lw: 8, seed: seed + 13 }); G.line(ctx, [[0, 0], [Math.cos(a / 12) * 60, Math.sin(a / 12) * 60]], { lw: 11, seed: seed + 14 }); G.ellipse(ctx, 0, 0, 9, 9, { fill: C.alert, lw: 2, seed }); },
  // A jar of money, `level` full, dropping to `to` at `drop_at`.
  jar(s, it, at, seed) { const { ctx } = s, v = lerp(it.level ?? 1, it.to ?? it.level ?? 1, over(s, it, "drop_at", 1.4)), h = 300 * v; ctx.save(); ctx.beginPath(); ctx.rect(-130, 150 - h, 260, h); ctx.clip(); for (let r = 0; r < 9; r++) for (let i = 0; i < 6; i++) G.ellipse(ctx, -108 + i * 44 + (r % 2) * 16, 136 - r * 34, 24, 18, { fill: C.gold, lw: 4, seed: seed + r * 7 + i }); ctx.restore(); G.rrect(ctx, -140, -170, 280, 330, 40, { fill: "rgba(210,235,240,0.3)", lw: 8, seed }); G.rrect(ctx, -116, -206, 232, 42, 10, { fill: C.steel, lw: 7, seed: seed + 1, hatch: shade() }); },
  beach({ ctx, t }, it, at, seed) { G.line(ctx, [[0, 0], [30, -330]], { lw: 14, seed }); ctx.save(); ctx.translate(30, -330); ctx.rotate(0.12 + 0.02 * Math.sin(t * 2)); for (let i = 0; i < 6; i++) { const a = Math.PI + (i * Math.PI) / 6, b = a + Math.PI / 6; G.shape(ctx, [[0, -10], [Math.cos(a) * 230, Math.sin(a) * 130], [Math.cos((a + b) / 2) * 236, Math.sin((a + b) / 2) * 136], [Math.cos(b) * 230, Math.sin(b) * 130]], { fill: i % 2 ? C.sheet : C.alert, lw: 5, seed: seed + i }); } ctx.restore(); G.poly(ctx, [[90, -10], [380, -40], [420, 10], [120, 44]], { fill: C.blue, lw: 6, seed: seed + 9, hatch: { color: "rgba(255,255,255,0.4)", gap: 22, angle: 1.4 } }); },
  // A sheet of tiles that shatters at `break_at`.
  tiles(s, it, at, seed) { const { ctx } = s, b = over(s, it, "break_at", 0.9), row = [3, 4, 5, 4, 3]; row.forEach((n, r) => { for (let i = 0; i < n; i++) { const k = r * 9 + i, x = (i - (n - 1) / 2) * 74, y = (r - 2) * 64, col = ["#F2B84B", "#CBD6D8", "#8FB3C9", "#EADFC8", "#7C8A93"][k % 5]; for (let j = 0; j < 3; j++) { const a0 = j * 2.094 + U.hash(k, 1), pts = [[0, 0], ...[0, 0.7, 1.4, 2.094].map((q) => [Math.cos(a0 + q) * 38, Math.sin(a0 + q) * 38])], sx = (U.hash(k, j, 2) - 0.5) * 260 * b, sy = (U.hash(k, j, 3) - 0.3) * 240 * b * b; ctx.save(); ctx.translate(x + sx, y + sy); ctx.rotate((U.hash(k, j, 4) - 0.5) * 5 * b); if (b < 0.02) { if (j === 0) G.poly(ctx, Array.from({ length: 6 }, (_, q) => [38 * Math.cos(q * 1.047 + 0.52), 38 * Math.sin(q * 1.047 + 0.52)]), { fill: col, lw: 5, seed: seed + k, step: 18, hatch: shade(0.1) }); } else G.poly(ctx, pts, { fill: col, lw: 4, seed: seed + k * 3 + j, step: 18 }); ctx.restore(); } } }); },
  tick({ ctx }, it, at, seed) { G.line(ctx, [[-44, 0], [-10, 38], [56, -50]], { color: C.green, lw: 22, seed }); },
  cross({ ctx }, it, at, seed) { G.line(ctx, [[-42, -42], [42, 42]], { color: C.alert, lw: 22, seed }); G.line(ctx, [[42, -42], [-42, 42]], { color: C.alert, lw: 22, seed: seed + 1 }); },
  // A train map, and somewhere on it, the toilets.
  trains({ ctx }, it, at, seed) { [["#C8452F", [[-330, -120], [-120, -120], [40, 40], [330, 40]]], ["#3D7AB8", [[-330, 90], [-60, 90], [120, -110], [330, -110]]], ["#5B8E5A", [[-200, 190], [-200, -200], [220, -200], [220, 190]]]].forEach(([color, pts], i) => { G.line(ctx, pts, { color, lw: 18, seed: seed + i }); pts.forEach(([x, y]) => G.ellipse(ctx, x, y, 17, 17, { fill: "#fff", lw: 6, seed: seed + x })); }); },
  relaybox({ ctx }, it, at, seed) { G.rrect(ctx, -190, -230, 380, 460, 20, { fill: "#D9C48F", lw: 8, seed, hatch: shade(0.1, 13) }); for (const [x, y] of [[-164, -204], [164, -204], [-164, 204], [164, 204]]) G.ellipse(ctx, x, y, 10, 10, { fill: C.line, lw: 4, seed: seed + x }); },

  // Tommy's stories.
  dog({ ctx, t }, it, at, seed) { Ch.dog(ctx, { x: 0, y: 0, s: 1, color: "#C98A4B", t, look: it.look || 0, happy: it.happy ?? 0.7, pose: it.pose || "sit", seed }); if (it.stout) G.ellipse(ctx, 0, -48, 92, 56, { fill: "#D9A062", lw: 5, seed: seed + 30 }); },
  // The bottom of a back door with a flap for a dog. `flipped` hinges the flap at the bottom, which is the wrong end.
  dogdoor(s, it, at, seed) {
    const { ctx, t } = s, fix = over(s, it, "fix_at", 0.8), wrong = it.flipped ? 1 - fix : 0, push = it.push_at === undefined ? 0 : Math.max(0, 1 - Math.abs(t - s.time(it.push_at) - 0.5) / 0.5);
    G.rrect(ctx, -190, -620, 380, 620, 10, { fill: "#6E9C8F", lw: 8, seed, hatch: shade(0.1, 16) }); G.rrect(ctx, -140, -570, 280, 200, 8, { fill: "#CFE6EA", lw: 7, seed: seed + 1 }); G.ellipse(ctx, 150, -330, 15, 15, { fill: C.gold, lw: 5, seed: seed + 2 });
    G.rrect(ctx, -112, -250, 224, 236, 10, { fill: "#3A2E28", lw: 8, seed: seed + 3 });
    ctx.save(); if (wrong > 0.5) { ctx.translate(0, -26); ctx.scale(1, 1 - 0.8 * push); } else { ctx.translate(0, -238); ctx.scale(1, 1 - 0.7 * push); }
    const y = wrong > 0.5 ? -200 : 0; G.rrect(ctx, -92, y, 184, 200, 8, { fill: "#E9E2D2", lw: 6, seed: seed + 4 }); G.ellipse(ctx, 0, y + 112, 30, 24, { fill: C.brown, lw: 1, seed: seed + 5 }); for (const k of [-34, -12, 12, 34]) G.ellipse(ctx, k, y + 72 + Math.abs(k) * 0.4, 10, 13, { fill: C.brown, lw: 1, seed: seed + 6 }); ctx.restore();
    const hinge = wrong > 0.5 ? -26 : -238; for (const k of [-60, 60]) G.rrect(ctx, k - 24, hinge - 11, 48, 22, 5, { fill: C.steel, lw: 5, seed: seed + 8 + k });
  },
  turkey({ ctx }, it, at, seed) {
    for (const k of [-1, 1]) { ctx.save(); ctx.translate(k * 78, 40); ctx.rotate(k * -0.75); G.rrect(ctx, -26, -14, 52, 100, 24, { fill: "#EBC3A4", lw: 6, seed: seed + k }); G.ellipse(ctx, 0, 100, 17, 15, { fill: C.sheet, lw: 5, seed: seed + k + 4 }); ctx.restore(); }
    G.ellipse(ctx, 0, 0, 122, 92, { fill: "#F1D2B8", lw: 7, seed: seed + 6, hatch: { color: "rgba(90,130,170,0.25)", gap: 12 } }); G.ellipse(ctx, -40, -34, 32, 16, { fill: "rgba(255,255,255,0.75)", lw: 1, seed: seed + 7 });
    for (const [x, y] of [[-100, -70], [104, -58], [10, -106]]) for (let i = 0; i < 3; i++) { const a = i * 1.047; G.line(ctx, [[x - Math.cos(a) * 18, y - Math.sin(a) * 18], [x + Math.cos(a) * 18, y + Math.sin(a) * 18]], { color: "#7FB2D6", lw: 5, seed: seed + 10 + i }); }
  },
  pillow({ ctx }, it, at, seed) { G.shape(ctx, [[-120, -66], [0, -52], [120, -66], [106, 0], [120, 66], [0, 54], [-120, 66], [-106, 0]], { fill: "#FBF8F0", lw: 6, seed, hatch: { color: "rgba(90,130,170,0.2)", gap: 22, angle: 1.57 } }); },
  // A paddling pool with dolphins on it. Bursts at `burst_at`.
  pool(s, it, at, seed) {
    const { ctx, t } = s, b = over(s, it, "burst_at", 0.3), d = it.burst_at === undefined ? 0 : Math.max(0, t - s.time(it.burst_at));
    if (b > 0) { G.ellipse(ctx, 0, 0, 250, 40, { fill: "#4B3527", lw: 7, seed }); for (let i = 0; i < 22; i++) { const a = -Math.PI * (0.1 + 0.8 * U.hash(i, 3)), v = 500 + 600 * U.hash(i, 4), y = Math.sin(a) * v * d + 800 * d * d; if (y < 60) G.ellipse(ctx, Math.cos(a) * v * d, y, 14, 18, { fill: "#8FC7E8", lw: 4, seed: seed + i }); } return; }
    G.ellipse(ctx, 0, -70, 290, 62, { fill: "#8FC7E8", lw: 7, seed }); G.shape(ctx, [[-290, -70], [-200, -28], [0, -10], [200, -28], [290, -70], [272, 30], [180, 64], [0, 76], [-180, 64], [-272, 30]], { fill: "#3D9BC8", lw: 7, seed: seed + 1 });
    for (const x of [-170, 0, 170]) G.shape(ctx, [[x - 48, 34], [x - 10, 4], [x + 30, 14], [x + 52, 38], [x + 22, 32], [x - 14, 28]], { fill: "#EAF6FB", lw: 4, seed: seed + x });
  },
  scrap({ ctx }, it, at, seed) { G.shape(ctx, [[-120, -60], [-40, -80], [50, -56], [120, -84], [104, 10], [70, 74], [30, 30], [-10, 86], [-60, 36], [-112, 60]], { fill: "#3D9BC8", lw: 6, seed }); G.shape(ctx, [[-54, 0], [-10, -34], [36, -22], [60, 6], [26, 0], [-14, -4]], { fill: "#EAF6FB", lw: 4, seed: seed + 1 }); },
  club({ ctx }, it, at, seed) {
    G.rrect(ctx, -360, -430, 720, 430, 6, { fill: "#E6C79A", lw: 8, seed, hatch: shade(0.08, 18) }); G.poly(ctx, [[-410, -420], [410, -420], [350, -520], [-350, -520]], { fill: "#8E4A3A", lw: 8, seed: seed + 1, hatch: shade(0.2, 14) });
    G.rrect(ctx, -250, -210, 130, 210, 6, { fill: C.brown, lw: 7, seed: seed + 2 }); for (const x of [-60, 150]) G.rrect(ctx, x, -240, 150, 110, 6, { fill: "#F9DF8E", lw: 7, seed: seed + x }); G.rrect(ctx, -270, -370, 540, 92, 8, { fill: C.sheet, lw: 7, seed: seed + 5 }); say(ctx, "BOWLS CLUB", 0, -350, { size: 58, fam: BIG, align: "center", width: 500 });
  },
  letter({ ctx }, it, at, seed) { G.rrect(ctx, -170, -105, 340, 210, 8, { fill: C.sheet, lw: 7, seed }); G.line(ctx, [[-168, -100], [0, 26], [168, -100]], { lw: 6, seed: seed + 1 }); G.rrect(ctx, 104, 44, 46, 46, 3, { fill: C.alert, lw: 4, seed: seed + 2 }); },
  // A rotary clothesline, turning from `spin_at`, with a passenger on one arm.
  clothesline(s, it, at, seed) {
    const { ctx, t } = s, d = it.spin_at === undefined ? 0 : Math.max(0, t - s.time(it.spin_at)), a = d < 2 ? d * d * 1.3 : 5.2 + (d - 2) * 5.2, k = 0.22;
    G.line(ctx, [[0, 0], [0, -560]], { lw: 24, seed }); G.line(ctx, [[0, 0], [0, -560]], { lw: 12, color: C.steel, seed });
    const tip = (i) => [Math.cos(a + i * 1.571) * 370, -560 + Math.sin(a + i * 1.571) * 370 * k];
    for (let i = 0; i < 4; i++) { G.line(ctx, [[0, -560], tip(i)], { lw: 13, color: C.steel, seed: seed + i }); for (const q of [0.5, 0.75, 1]) { const m = (p) => [p[0] * q, -560 + (p[1] + 560) * q]; G.line(ctx, [m(tip(i)), m(tip(i + 1))], { lw: 4, seed: seed + 9 + i }); } }
    for (let i = 1; i < 4; i++) { const [x, y] = tip(i), w = 30 * U.noise1(t * 4, i); G.poly(ctx, [[x - 42, y], [x + 42, y], [x + 50 + w, y + 120], [x - 34 + w, y + 126]], { fill: ["#F2B84B", "#C8452F", "#8FB3C9"][i - 1], lw: 5, seed: seed + 20 + i }); }
    const [x, y] = tip(0), out = Math.min(1.1, d * 0.5) * Math.cos(a); ctx.save(); ctx.translate(x, y); ctx.rotate(-out); ctx.scale(0.62, 0.62); Ch.person(ctx, { x: 0, y: 560, s: 1, pose: "stand", style: CAST.wombat, gesture: "cheer", mouth: "grin", shadow: false }); ctx.restore();
  },
  boot({ ctx }, it, at, seed) { G.shape(ctx, [[-60, -110], [20, -110], [26, -20], [100, 6], [112, 50], [-62, 50]], { fill: C.brown, lw: 7, seed, hatch: shade() }); G.line(ctx, [[-64, 56], [114, 56]], { lw: 16, seed: seed + 1 }); for (const y of [-80, -52, -24]) G.line(ctx, [[-10, y], [28, y + 8]], { color: C.sheet, lw: 6, seed: seed + y }); },
  // Darryl's boat. Goes down at `sink_at`.
  boat(s, it, at, seed) {
    const { ctx, t } = s, k = over(s, it, "sink_at", 2.6); ctx.translate(0, 230 * k); ctx.rotate(0.04 * Math.sin(t * 1.6) + 0.5 * k);
    G.line(ctx, [[-20, -100], [-20, -330]], { lw: 14, seed }); G.poly(ctx, [[-4, -320], [190, -130], [-4, -120]], { fill: C.sheet, lw: 6, seed: seed + 1 });
    G.poly(ctx, [[-260, -110], [270, -110], [190, 40], [-200, 40]], { fill: "#C8452F", lw: 8, seed: seed + 2, hatch: shade() }); G.line(ctx, [[-248, -76], [252, -76]], { color: C.sheet, lw: 14, seed: seed + 3 });
  },
  lake({ ctx, t }, it, at, seed) { const w = it.w || 1100, h = it.h || 360, top = Array.from({ length: 23 }, (_, i) => [(i / 22 - 0.5) * w, 9 * Math.sin(i * 1.3 + t * 2)]); ctx.save(); ctx.globalAlpha *= 0.82; G.poly(ctx, [...top, [w / 2, h], [-w / 2, h]], { fill: "#3F7FA6", lw: 6, seed, hatch: { color: "rgba(255,255,255,0.14)", gap: 20, angle: 0 } }); ctx.restore(); },
  // A caravan with an oven that was, technically, checked. Burns from `burn_at`.
  caravan(s, it, at, seed) {
    const { ctx, t } = s, b = over(s, it, "burn_at", 0.8);
    G.rrect(ctx, -330, -330, 620, 300, 70, { fill: b > 0.5 ? "#8A8076" : "#F3EBD8", lw: 8, seed, hatch: shade(0.08 + 0.3 * b, 12) }); G.line(ctx, [[-326, -150], [286, -150]], { color: "#F2A23A", lw: 26, seed: seed + 1 }); G.rrect(ctx, -250, -270, 190, 100, 12, { fill: b > 0.5 ? "#F2A23A" : "#CFE6EA", lw: 7, seed: seed + 2 }); G.rrect(ctx, 70, -270, 120, 236, 10, { fill: "#8FB3C9", lw: 7, seed: seed + 3 });
    G.ellipse(ctx, -120, -22, 56, 56, { fill: C.dark, lw: 7, seed: seed + 4 }); G.ellipse(ctx, -120, -22, 22, 22, { fill: C.steel, lw: 5, seed: seed + 5 }); G.line(ctx, [[288, -40], [400, -40]], { lw: 14, seed: seed + 6 });
    if (b > 0) for (let i = 0; i < 9; i++) { const u = (t * 0.6 + i / 9) % 1, x = -260 + i * 62; G.shape(ctx, [[x - 40, -310], [x - 20, -380 - 80 * b * (0.6 + 0.4 * U.noise1(t * 9, i))], [x, -350], [x + 18, -420 - 90 * b * U.noise1(t * 8, i + 9)], [x + 40, -310]], { fill: i % 2 ? "#F2A23A" : "#E4572E", lw: 5, seed: seed + 20 + i, alpha: b }); G.ellipse(ctx, x + 30 * Math.sin(u * 6), -430 - 330 * u, 30 + 50 * u, 24 + 40 * u, { fill: "#8d8580", stroke: "rgba(40,30,20,0.2)", lw: 3, seed: seed + 40 + i, alpha: 0.6 * b * (1 - u) }); }
  },
  oven({ ctx }, it, at, seed) { G.rrect(ctx, -170, -220, 340, 440, 16, { fill: "#EFE9DB", lw: 8, seed, hatch: shade(0.08) }); for (const x of [-110, -38, 38, 110]) G.ellipse(ctx, x, -168, 20, 20, { fill: C.dark, lw: 5, seed: seed + x }); G.rrect(ctx, -126, -100, 252, 220, 12, { fill: "#F2A23A", lw: 8, seed: seed + 5, hatch: { color: "rgba(200,69,47,0.5)", gap: 14 } }); G.line(ctx, [[-110, -122], [110, -122]], { lw: 12, seed: seed + 6 }); },
  chairs({ ctx }, it, at, seed) { for (let i = 0; i < (it.n || 5); i++) { const y = -i * 46; G.rrect(ctx, -70 + i * 5, y - 130, 140, 26, 6, { fill: "#C9A36B", lw: 6, seed: seed + i }); G.line(ctx, [[-62 + i * 5, y - 104], [-70 + i * 5, y]], { lw: 9, seed: seed + 10 + i }); G.line(ctx, [[62 + i * 5, y - 104], [70 + i * 5, y]], { lw: 9, seed: seed + 20 + i }); G.line(ctx, [[-66 + i * 5, y - 130], [-76 + i * 5, y - 250]], { lw: 9, seed: seed + 30 + i }); } },
  urn({ ctx, t }, it, at, seed) { G.rrect(ctx, -80, -230, 160, 200, 18, { fill: C.steel, lw: 7, seed, hatch: shade(0.2) }); G.rrect(ctx, -92, -262, 184, 36, 10, { fill: "#8A8076", lw: 6, seed: seed + 1 }); G.line(ctx, [[0, -60], [0, -34], [18, -20]], { lw: 11, seed: seed + 2 }); G.rrect(ctx, -240, -26, 480, 30, 6, { fill: C.brown, lw: 7, seed: seed + 3 }); for (const x of [-210, 210]) G.line(ctx, [[x, 4], [x, 200]], { lw: 13, seed: seed + x }); for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1; G.ellipse(ctx, 16 * Math.sin(u * 7 + i), -280 - 110 * u, 14 + 16 * u, 12 + 12 * u, { fill: "#fff", stroke: "rgba(60,50,40,0.2)", lw: 3, seed: seed + 9 + i, alpha: 0.6 * (1 - u) }); } },
  skip({ ctx }, it, at, seed) { G.poly(ctx, [[-120, -170], [-60, -250], [0, -190], [70, -270], [130, -180]], { fill: "#B9A48A", lw: 6, seed: seed + 1 }); G.poly(ctx, [[-290, -190], [290, -190], [220, 0], [-220, 0]], { fill: "#E0A62E", lw: 9, seed, hatch: shade(0.14, 14) }); for (const x of [-140, 0, 140]) G.line(ctx, [[x, -180], [x * 0.8, -10]], { lw: 9, seed: seed + x }); },
  // Two bells and a digital face, reading `text`.
  waker({ ctx, t }, it, at, seed) { for (const k of [-1, 1]) { G.line(ctx, [[k * 90, 100], [k * 120, 150]], { lw: 14, seed: seed + k }); G.ellipse(ctx, k * 86, -128, 58, 44, { fill: C.gold, lw: 7, seed: seed + 3 + k }); } G.rrect(ctx, -190, -110, 380, 220, 30, { fill: C.alert, lw: 8, seed, hatch: shade() }); G.rrect(ctx, -150, -72, 300, 144, 14, { fill: "#24302A", lw: 6, seed: seed + 1 }); say(ctx, it.text || "7:00", 0, -40, { size: 84, fam: BIG, align: "center", width: 280, color: "#9BE29A" }); },
  parcel({ ctx }, it, at, seed) { G.rrect(ctx, -230, -150, 460, 300, 10, { fill: "#C99E68", lw: 8, seed, hatch: shade(0.12, 14) }); G.line(ctx, [[0, -148], [0, 148]], { color: "#E9D9B8", lw: 40, seed: seed + 1 }); },
  // A printed label. `text` is what it says.
  label({ ctx }, it, at, seed) { G.rrect(ctx, -250, -70, 500, 140, 12, { fill: "#FDFBF4", lw: 7, seed }); say(ctx, it.text, 0, 0, { size: 70, min: 40, fam: BIG, align: "center", valign: "middle", width: 450, height: 80 }); },
};

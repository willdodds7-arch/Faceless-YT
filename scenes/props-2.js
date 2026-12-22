// Things drawn for one episode, added to PROPS. Same rules as props.js: each is drawn around its own origin.

// A ring of points, for bolt circles and dials.
const around = (n, r, k = 1) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832 - 1.5708; return [Math.cos(a) * r, Math.sin(a) * r * k]; });
const smile = (ctx, y, seed, mood = 1) => { for (const k of [-1, 1]) G.ellipse(ctx, k * 24, y, 6, 9, { fill: C.ink, lw: 1, seed }); G.line(ctx, [[-20, y + 28], [0, y + 28 + 12 * mood], [20, y + 28]], { lw: 6, seed: seed + 1 }); };

Object.assign(PROPS, {
  // Episode 2: a satellite, a cart, and 24 bolts.
  // Stands on its base at the origin. `mood` runs from -1 to 1, or leave out for no face.
  satellite({ ctx }, it, at, seed) {
    G.poly(ctx, [[-70, -60], [70, -60], [96, 0], [-96, 0]], { fill: C.steel, lw: 6, seed, hatch: shade(0.14) });
    for (let i = 0; i < 4; i++) G.rrect(ctx, -150 + i * 13, -400 + i * 4, 22, 320, 3, { fill: "#2F3C52", lw: 4, seed: seed + 1 + i });
    G.rrect(ctx, -92, -420, 190, 362, 10, { fill: C.gold, lw: 7, seed: seed + 6, hatch: { color: "rgba(150,80,10,0.32)", gap: 11 } });
    for (const y of [-388, -320, -252]) { G.rrect(ctx, 52, y, 76, 52, 6, { fill: ["#C8452F", C.sheet, "#C8452F"][(-y - 252) / 68], lw: 5, seed: seed - y }); }
    for (const x of [-60, 34]) G.rrect(ctx, x, -480, 62, 62, 6, { fill: "#D9762E", lw: 5, seed: seed + 9 + x }); G.ellipse(ctx, -4, -500, 40, 14, { fill: C.sheet, lw: 5, seed: seed + 12 });
    if (it.mood !== undefined) smile(ctx, -210, seed + 20, it.mood);
  },
  redtag({ ctx, t }, it, at, seed) { ctx.rotate(0.12 * Math.sin(t * 2.2 + seed)); G.line(ctx, [[0, 0], [0, 46]], { lw: 5, seed }); G.poly(ctx, [[-52, 74], [-24, 44], [24, 44], [52, 74], [52, 190], [-52, 190]], { fill: C.alert, lw: 6, seed: seed + 1 }); G.ellipse(ctx, 0, 66, 9, 9, { fill: C.sheet, lw: 4, seed: seed + 2 }); say(ctx, "DO NOT\nUSE", 0, 124, { size: 32, min: 20, fam: BIG, align: "center", valign: "middle", width: 98, height: 84, color: "#fff" }); },
  // The turnover cart, side on, standing on the floor at the origin. It tilts to `tilt_to` degrees from `tilt_at` over `tilt_dur` seconds.
  // `bolts` joins the plate to the cart. Without them, everything above the join leaves at `slip_at`. `sat: false` shows it empty.
  cart(s, it, at, seed) {
    const { ctx } = s, deg = Math.PI / 180, k = it.tilt_at === undefined ? 0 : clamp((s.t - s.time(it.tilt_at)) / (it.tilt_dur || 3)), a = (it.tilt_to || 0) * deg * k;
    const d = it.slip_at === undefined ? -1 : s.t - s.time(it.slip_at), slide = clamp(d / 0.55), fall = clamp((d - 0.5) / 0.55);
    const join = (y) => { for (const x of [-120, -72, -24, 24, 72, 120]) { G.line(ctx, [[x, y - 26], [x, y + 26]], { lw: 11, seed: seed + x }); G.rrect(ctx, x - 14, y - 40, 28, 16, 3, { fill: C.steel, lw: 4, seed: seed + x + 1 }); } };
    G.poly(ctx, [[-230, -70], [230, -70], [200, -34], [-200, -34]], { fill: "#E0A62E", lw: 7, seed, hatch: shade(0.14, 13) });
    for (const x of [-160, 160]) G.ellipse(ctx, x, -24, 25, 25, { fill: C.dark, lw: 6, seed: seed + 2 }); G.poly(ctx, [[-60, -70], [60, -70], [26, -190], [-26, -190]], { fill: "#E0A62E", lw: 7, seed: seed + 3 });
    const upper = () => { G.rrect(ctx, -170, -52, 340, 26, 5, { fill: C.blue, lw: 6, seed: seed + 6 }); if (it.sat !== false) { ctx.save(); ctx.translate(0, -54); PROPS.satellite(s, { mood: it.mood !== undefined && d > 0.5 ? -1 : it.mood }, at, seed + 30); ctx.restore(); } };
    ctx.save(); ctx.translate(0, -190); ctx.rotate(a); G.rrect(ctx, -170, -22, 340, 26, 5, { fill: C.steel, lw: 6, seed: seed + 5 }); if (d < 0) { upper(); if (it.bolts) join(-26); } ctx.restore();
    G.ellipse(ctx, 0, -190, 20, 20, { fill: C.dark, lw: 6, seed: seed + 7 });
    if (it.tag) { ctx.save(); ctx.translate(-120, -66); ctx.scale(0.62, 0.62); PROPS.redtag(s, {}, at, seed + 8); ctx.restore(); }
    if (d >= 0) { const down = fall * fall; ctx.save(); ctx.translate(Math.cos(a) * 190 * slide + 230 * fall, -190 + Math.sin(a) * 190 * slide + 96 * down); ctx.rotate(a + (Math.PI / 2 - a) * down); upper(); ctx.restore(); }
  },
  // A round plate from above with `n` holes. `fill` is "none", "all" or "half". Bolts lift out from `out_at` over `out_dur`, go in from `in_at`,
  // a cloth passes over from `wipe_at`, and paint goes round each hole at `ring_at`.
  boltplate(s, it, at, seed) {
    // The last bolt is gone 1.6 times `out_dur` after the first moves, so hurry when the scene would end before that.
    const pull = it.out_at === undefined || s.end === undefined ? it.out_dur || 2 : Math.min(it.out_dur || 2, Math.max(0.1, (s.end - 0.3 - s.time(it.out_at)) / 1.6));
    const { ctx, t } = s, n = it.n || 24, r = it.r || 230, big = n > 40 ? 6.5 : 15, out = it.out_at === undefined ? 0 : (t - s.time(it.out_at)) / pull, inn = it.in_at === undefined ? 1 : (t - s.time(it.in_at)) / (it.in_dur || 2), paint = over(s, it, "ring_at", 1.2);
    G.ellipse(ctx, 0, 0, r + 46, r + 46, { fill: it.fillTone || C.blue, lw: 8, seed, hatch: { color: "rgba(255,255,255,0.14)", gap: 16 } }); G.ellipse(ctx, 0, 0, r - 46, r - 46, { fill: C.steel, lw: 6, seed: seed + 1, hatch: shade(0.1, 15) });
    around(n, r).forEach(([x, y], i) => {
      if (paint > i / n) G.ellipse(ctx, x, y, big + 11, big + 11, { fill: "#FFE45C", lw: 4, seed: seed + i });
      G.ellipse(ctx, x, y, big, big, { fill: "#1C1816", lw: n > 40 ? 2 : 4, seed: seed + 3 + i });
      const has = it.fill === "all" || (it.fill === "half" && i % 2 === 0), gone = clamp(out * 1.25 - i / n), come = clamp((inn * 1.25 - i / n) * 6);
      if (has && gone < 1 && come > 0) { const q = big * 1.35; ctx.save(); ctx.translate(x, y - 90 * gone * gone); ctx.globalAlpha *= (1 - gone) * come; G.poly(ctx, around(6, q), { fill: C.gold, lw: n > 40 ? 2 : 5, seed: seed + 40 + i }); ctx.restore(); }
    });
    if (it.wipe_at !== undefined) { const w = (t - s.time(it.wipe_at)) / (it.wipe_dur || 3.5); if (w > 0 && w < 1) { const g = w * 6.2832 - 1.5708; ctx.save(); ctx.translate(Math.cos(g) * r, Math.sin(g) * r); ctx.rotate(0.3 * Math.sin(t * 9)); G.shape(ctx, [[-74, -46], [-10, -60], [70, -48], [80, 20], [52, 56], [-20, 46], [-70, 54], [-86, 0]], { fill: "#F3EFE4", lw: 6, seed: seed + 90, hatch: { color: "rgba(90,130,170,0.35)", gap: 16 } }); ctx.restore(); } }
  },
  bolt({ ctx }, it, at, seed) { G.rrect(ctx, -20, -20, 40, 150, 4, { fill: C.steel, lw: 6, seed }); for (let i = 0; i < 6; i++) G.line(ctx, [[-20, 24 + i * 17], [20, 34 + i * 17]], { lw: 4, seed: seed + i }); G.rrect(ctx, -46, -66, 92, 48, 6, { fill: C.gold, lw: 7, seed: seed + 9 }); },
  boltbag(s, it, at, seed) { const { ctx, t } = s; ctx.rotate(0.05 * Math.sin(t * 2)); G.line(ctx, [[0, -190], [0, -96]], { lw: 9, seed }); G.shape(ctx, [[-30, -100], [30, -100], [104, 20], [96, 120], [0, 144], [-96, 120], [-104, 20]], { fill: "#C99E68", lw: 8, seed: seed + 1, hatch: shade(0.14, 13) }); for (const [x, r] of [[-38, -0.5], [2, 0.1], [40, 0.6]]) { ctx.save(); ctx.translate(x, -106); ctx.rotate(r); ctx.scale(0.42, 0.42); PROPS.bolt(s, {}, at, seed + x); ctx.restore(); } say(ctx, "24", 0, 44, { size: 88, fam: BIG, align: "center", valign: "middle", width: 160 }); },
  // Darryl's whole business. `engaged` turns the little sign red.
  portaloo({ ctx }, it, at, seed) {
    G.rrect(ctx, -150, -500, 300, 500, 12, { fill: "#3D9BC8", lw: 9, seed, hatch: shade(0.1, 16) }); G.poly(ctx, [[-172, -496], [172, -496], [140, -552], [-140, -552]], { fill: "#F3EFE4", lw: 8, seed: seed + 1 }); G.rrect(ctx, -106, -440, 212, 420, 8, { fill: "#57B4DC", lw: 7, seed: seed + 2 });
    for (let i = 0; i < 4; i++) G.line(ctx, [[-60, -400 + i * 18], [60, -400 + i * 18]], { lw: 5, seed: seed + 5 + i }); G.rrect(ctx, 36, -262, 52, 24, 5, { fill: it.engaged ? C.alert : C.green, lw: 5, seed: seed + 10 }); say(ctx, "DARRYL'S", 0, -318, { size: 40, min: 26, fam: BIG, align: "center", width: 190 });
  },
  trailer(s, it, at, seed) { const { ctx, t } = s, a = it.roll ? t * 9 : 0; G.line(ctx, [[-240, -66], [-400, -58]], { lw: 14, seed }); G.rrect(ctx, -240, -92, 500, 40, 5, { fill: "#8A8076", lw: 8, seed: seed + 1, hatch: shade(0.2) }); for (const x of [-20, 110]) { G.ellipse(ctx, x, -44, 44, 44, { fill: C.dark, lw: 6, seed: seed + 2 }); G.line(ctx, [[x + Math.cos(a) * 28, -44 + Math.sin(a) * 28], [x - Math.cos(a) * 28, -44 - Math.sin(a) * 28]], { color: C.line, lw: 6, seed: seed + 3 }); } },
  // A strap that is not doing anything.
  strap({ ctx }, it, at, seed) { G.line(ctx, [[-150, 0], [-90, -34], [-20, 8], [60, -26], [150, 4]], { color: "#F28A3A", lw: 26, seed }); G.rrect(ctx, -34, -36, 74, 60, 6, { fill: C.steel, lw: 6, seed: seed + 1 }); },
  // A page with one box, one word and one tick.
  checklist({ ctx }, it, at, seed) { G.tornPaper(ctx, -210, -260, 420, 520, { fill: C.sheet, seed, tear: 3 }); say(ctx, it.title || "TO DO", 0, -222, { size: 52, fam: BIG, align: "center", width: 360 }); (it.lines || []).forEach((w, i) => { const y = -90 + i * 104; G.rrect(ctx, -166, y - 26, 54, 54, 5, { fill: "#fff", lw: 6, seed: seed + i }); G.line(ctx, [[-160, y - 2], [-142, y + 18], [-102, y - 42]], { color: C.green, lw: 12, seed: seed + 9 + i }); say(ctx, w, -84, y, { size: 50, min: 28, valign: "middle", width: 270 }); }); },
  fryingpan({ ctx, t }, it, at, seed) { G.shape(ctx, [[-330, 40], [-200, -10], [0, 6], [200, -14], [330, 40], [280, 120], [-280, 120]], { fill: C.brown, lw: 7, seed: seed + 5, hatch: shade(0.25) }); G.line(ctx, [[150, -30], [400, -120]], { lw: 34, seed }); G.poly(ctx, [[-180, -70], [180, -70], [140, 14], [-140, 14]], { fill: C.dark, lw: 8, seed: seed + 1 }); const w = 8 * Math.sin(t * 1.6); G.line(ctx, [[0, -70], [w, -200], [w * 1.6, -310]], { color: C.green, lw: 14, seed: seed + 2 }); for (const [x, y] of [[-70, -170], [74, -230], [-60, -290], [50, -330]]) G.shape(ctx, [[w, y + 20], [x * 0.6, y - 24], [x + w, y], [x * 0.6, y + 24]], { fill: C.green, lw: 5, seed: seed + x }); for (const [x, y] of [[-54, -224], [58, -170]]) G.ellipse(ctx, x + w, y, 34, 32, { fill: C.alert, lw: 6, seed: seed + x + 3 }); },
  // Glenn's tools and their outlines. The hammer leaves at `gone_at`. `mug` adds the outline of a mug, and `mug_at` hangs one there.
  shadowboard(s, it, at, seed) {
    const { ctx } = s, gone = over(s, it, "gone_at", 0.3), mug = it.mug_at === undefined ? 0 : over(s, it, "mug_at", 0.4);
    G.rrect(ctx, -440, -300, 880, 600, 10, { fill: "#D8B98A", lw: 9, seed, hatch: shade(0.07, 20) });
    const line = { color: "#fff", lw: 9 }, draw = (x, y, paint, shown) => { ctx.save(); ctx.translate(x, y); paint(true); if (shown > 0) { ctx.globalAlpha *= shown; paint(false); } ctx.restore(); };
    draw(-270, -20, (o) => { if (o) { G.rrect(ctx, -30, -110, 60, 280, 14, { fill: "rgba(60,40,20,0.35)", stroke: "#fff", lw: line.lw, seed }); G.rrect(ctx, -112, -190, 224, 96, 14, { fill: "rgba(60,40,20,0.35)", stroke: "#fff", lw: line.lw, seed: seed + 1 }); } else { G.rrect(ctx, -18, -110, 36, 268, 8, { fill: C.brown, lw: 6, seed: seed + 2 }); G.rrect(ctx, -98, -178, 196, 72, 8, { fill: C.steel, lw: 7, seed: seed + 3 }); } }, 1 - gone);
    draw(10, 0, (o) => { const g = o ? 14 : 0, f = o ? "rgba(60,40,20,0.35)" : C.steel, st = o ? "#fff" : C.ink; G.poly(ctx, [[-34 - g, -190 - g], [34 + g, -190 - g], [22 + g, 60], [-22 - g, 60]], { fill: f, stroke: st, lw: 7, seed: seed + 4 }); G.rrect(ctx, -50 - g, 56, 100 + 2 * g, 100 + g, 14, { fill: o ? f : "#D9762E", stroke: st, lw: 7, seed: seed + 5 }); }, 1);
    draw(200, -60, (o) => { G.ellipse(ctx, 0, -80, 62, 62, { fill: o ? "rgba(60,40,20,0.35)" : C.steel, stroke: o ? "#fff" : C.ink, lw: 8, seed: seed + 6 }); G.rrect(ctx, -22, -24, 44, 210, 12, { fill: o ? "rgba(60,40,20,0.35)" : C.steel, stroke: o ? "#fff" : C.ink, lw: 8, seed: seed + 7 }); }, 1);
    if (it.mug) draw(350, 170, (o) => { G.ellipse(ctx, 62, 0, 30, 36, { fill: null, stroke: o ? "#fff" : C.ink, lw: 12, seed: seed + 8 }); G.rrect(ctx, -56, -62, 112, 124, 12, { fill: o ? "rgba(60,40,20,0.35)" : "#8FB3C9", stroke: o ? "#fff" : C.ink, lw: 8, seed: seed + 9 }); }, mug);
  },
  mug({ ctx, t }, it, at, seed) { G.ellipse(ctx, 92, 0, 44, 54, { fill: null, lw: 18, seed }); G.rrect(ctx, -86, -96, 172, 192, 16, { fill: "#8FB3C9", lw: 8, seed: seed + 1, hatch: shade(0.1) }); if (it.text) say(ctx, it.text, 0, 0, { size: 44, min: 22, fam: BIG, align: "center", valign: "middle", width: 150, height: 130 }); for (let i = -1; i < 2; i++) G.line(ctx, [[i * 34, -120], [i * 34 + 10 * Math.sin(t * 3 + i), -150], [i * 34 - 6, -182]], { color: C.muted, lw: 5, seed: seed + 4 + i, alpha: 0.6 }); },
  drawer({ ctx }, it, at, seed) { G.poly(ctx, [[-300, -40], [300, -40], [360, 160], [-360, 160]], { fill: "#C9A36B", lw: 9, seed, hatch: shade(0.12, 16) }); for (let i = 0; i < 13; i++) { ctx.save(); ctx.translate(-240 + i * 40, -56 - 40 * U.hash(i, 4)); ctx.rotate(U.hash(i, 7) * 3 - 1.5); if (i % 3 === 0) { ctx.scale(0.5, 0.5); PROPS.bolt({ ctx }, {}, at, seed + i); } else G.rrect(ctx, -12, -70, 24, 130, 8, { fill: [C.alert, C.blue, C.gold, C.green][i % 4], lw: 5, seed: seed + i }); ctx.restore(); } G.poly(ctx, [[-360, 160], [360, 160], [340, 290], [-340, 290]], { fill: "#B88D55", lw: 9, seed: seed + 1 }); G.line(ctx, [[-60, 220], [60, 220]], { lw: 18, seed: seed + 2 }); },
  phone({ ctx, t }, it, at, seed) { if (it.ring) ctx.rotate(0.07 * Math.sin(t * 34) * (Math.sin(t * 3) > -0.2 ? 1 : 0)); G.poly(ctx, [[-130, -30], [130, -30], [170, 130], [-170, 130]], { fill: C.alert, lw: 8, seed, hatch: shade(0.16, 13) }); G.ellipse(ctx, 0, 54, 56, 50, { fill: C.sheet, lw: 7, seed: seed + 1 }); around(8, 34, 0.9).forEach(([x, y]) => G.ellipse(ctx, x, y + 54, 6, 6, { fill: C.ink, lw: 1, seed })); G.shape(ctx, [[-190, -120], [-110, -130], [-90, -86], [90, -86], [110, -130], [190, -120], [196, -40], [110, -36], [84, -52], [-84, -52], [-110, -36], [-196, -40]], { fill: C.alert, lw: 8, seed: seed + 2 }); },
  // A turning tray of sauces.
  lazysusan({ ctx, t }, it, at, seed) { G.rrect(ctx, -60, 20, 120, 50, 8, { fill: C.brown, lw: 7, seed }); G.ellipse(ctx, 0, 0, 300, 74, { fill: "#C9A36B", lw: 9, seed: seed + 1, hatch: shade(0.1, 16) }); const all = [0, 1, 2, 3, 4].map((i) => { const a = i * 1.2566 + t * 0.9; return [Math.cos(a) * 210, Math.sin(a) * 46, i]; }).sort((p, q) => p[1] - q[1]); for (const [x, y, i] of all) { G.rrect(ctx, x - 30, y - 150, 60, 150, 14, { fill: [C.alert, C.gold, C.green, "#6B4A2B", C.sheet][i], lw: 6, seed: seed + 5 + i }); G.poly(ctx, [[x - 18, y - 148], [x + 18, y - 148], [x + 8, y - 196], [x - 8, y - 196]], { fill: C.sheet, lw: 5, seed: seed + 12 + i }); } },
  house({ ctx }, it, at, seed) { G.rrect(ctx, -300, -330, 600, 330, 4, { fill: "#E9D3AE", lw: 9, seed, hatch: shade(0.07, 20) }); G.poly(ctx, [[-360, -326], [360, -326], [230, -500], [-230, -500]], { fill: "#A5513C", lw: 9, seed: seed + 1, hatch: shade(0.18, 14) }); G.rrect(ctx, -50, -220, 110, 220, 6, { fill: "#6E8C7A", lw: 7, seed: seed + 2 }); for (const x of [-240, 120]) G.rrect(ctx, x, -240, 130, 110, 6, { fill: it.dark ? "#4C4A55" : "#F9DF8E", lw: 7, seed: seed + x }); const low = it.gutter ? 26 : 0; G.line(ctx, [[-366, -322], [366, -322 + low]], { color: "#8A8076", lw: 20, seed: seed + 4 }); },
  ladder({ ctx }, it, at, seed) { for (const k of [-1, 1]) G.line(ctx, [[k * 60, 0], [k * 44, -560]], { color: C.steel, lw: 20, seed: seed + k }); for (const k of [-1, 1]) G.line(ctx, [[k * 60, 0], [k * 44, -560]], { lw: 5, seed: seed + k + 5 }); for (let i = 0; i < 8; i++) G.line(ctx, [[-56 + i, -50 - i * 68], [56 - i, -50 - i * 68]], { lw: 11, seed: seed + 9 + i }); },
});

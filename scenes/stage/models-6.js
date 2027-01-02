// Things for the 3D stage: Helios, the wing that flew by itself, and the longest, heaviest sandwich. The same shape as models.js.
// Points along something long and bendy, lying along x with its middle at the origin. bend: how far the ends curl up (1 is about 57 degrees at the tip). hinge: 0 to 1 folds it shut at the middle.
function bendy(half, n, bend, hinge = 0) {
  const step = half / n, tilt = (d) => bend * (d / half) + hinge * (Math.PI / 2) * soft(clamp(d / (half * 0.16))), out = [{ x: 0, y: 0, a: 0, d: 0 }];
  let x = 0, y = 0; for (let i = 1; i <= n; i++) { const a = tilt((i - 0.5) * step); x += Math.cos(a) * step; y += Math.sin(a) * step; out.push({ x, y, a: tilt(i * step), d: i * step }); }
  return { at(u) { const k = Math.min(1, Math.abs(u)) * n, i = Math.min(n - 1, Math.floor(k)), p = out[i], q = out[i + 1], f = k - i, s = Math.sign(u) || 1; return { x: s * lerp(p.x, q.x, f), y: lerp(p.y, q.y, f), a: s * lerp(p.a, q.a, f) }; }, top: y };
}
const solarSkin = () => paint2d("solar-helios", 256, 256, (c) => { c.fillStyle = "#E9EEF0"; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) { c.fillStyle = (x + y) % 2 ? "#26407A" : "#1E3363"; c.fillRect(x * 128 + 5, y * 56 + 34, 118, 48); } });
const crustSkin = () => paint2d("crust", 256, 256, (c) => { c.fillStyle = "#D9A05A"; c.fillRect(0, 0, 256, 256); speckle(c, 256, 256, (h) => (h > 0.5 ? "rgba(255,236,190,0.35)" : "rgba(120,66,20,0.22)"), 260, 9); });

Object.assign(MODELS, {
  // Helios, nose towards the camera, wing along x, middle of the wing at y 0 when flat. Far shorter for its width than the real one.
  // bend: as in `bendy`; about 0.25 is a calm day, 0.75 is the line they must not cross, 1.05 is the last one. lumps: 0 to 1 puts on the fuel cell and the two tanks. tanks: 0 to 1 for the tanks alone (follows lumps).
  // peel: 0 to 1 rips the top skin off. flaps: 0 to 1 tips up the middle flaps only (seen from behind). twist: degrees the tips turn nose up. mood, face: false. spin: how fast the propellers go. stay: true keeps the middle still. half: metres from middle to tip. color: a plain wing in one colour.
  helios(g, spec) {
    const half = spec.half || 3.4, chord = spec.chord || 0.62, N = 15, white = "#F6F4EC", segs = [], put = (o, u, extra) => { const h = new T.Group(); g.add(h); h.add(o); segs.push({ h, u, ...extra }); return h; };
    for (let i = -N; i <= N; i++) {
      const u = i / (N + 0.5), w = (half / (N + 0.5)) * 1.06, q = new T.Group();
      at(box(w, 0.05, chord, spec.color || "#DCE6E8", { line: 0.012 }), 0, 0, 0, q); at(lying(drum(0.055, w, spec.color || white, { line: 0.01 })), 0, 0.004, chord / 2, q);
      const h = put(q, u), top = at(new T.Mesh(new T.BoxGeometry(w, 0.012, chord * 0.86), new T.MeshLambertMaterial({ map: spec.color ? grain() : solarSkin(), color: spec.color || "#ffffff" })), 0, 0.034, -0.01, h); top.castShadow = true; segs.at(-1).top = top;
      const flap = new T.Group(); flap.position.set(0, 0, -chord / 2); h.add(flap); at(box(w * 0.98, 0.03, 0.17, Math.abs(u) > 0.67 ? "#AEBAC0" : "#E8672C", { line: 0.008 }), 0, 0, -0.09, flap); segs.at(-1).flap = flap;
    }
    const props = []; if (spec.motors !== false) for (const k of [-0.92, -0.74, -0.56, -0.38, -0.2, 0.2, 0.38, 0.56, 0.74, 0.92]) { const q = new T.Group(); const n = drum(0.045, 0.24, "#B9C4C9", { line: 0.008 }); n.rotation.x = Math.PI / 2; at(n, 0, 0.02, chord / 2 + 0.12, q); const b = new T.Group(); b.position.set(0, 0.02, chord / 2 + 0.26); q.add(b); at(box(0.5, 0.045, 0.012, "#F6F4EC", { line: 0.006 }), 0, 0, 0, b); at(drum(0.03, 0.03, "#C8321E", { line: 0 }), 0, 0, 0.01, b).rotation.x = Math.PI / 2; put(q, k); props.push({ b, k }); }
    if (spec.pods !== false) for (const k of [-0.64, -0.3, 0.3, 0.64]) { const q = new T.Group(); at(box(0.1, 0.34, 0.5, white, { line: 0.01 }), 0, -0.2, 0, q); at(box(0.105, 0.1, 0.505, "#E8672C", { line: 0 }), 0, -0.32, 0, q); const w = drum(0.06, 0.05, "#33343C", { line: 0.006 }); w.rotation.z = Math.PI / 2; at(w, 0, -0.41, 0.15, q); put(q, k); }
    // The three lumps: a fuel cell in the middle, and a tank of hydrogen a long way out on each side.
    const cell = new T.Group(); at(box(0.62, 0.5, 0.7, "#F2B84B"), 0, -0.29, 0, cell); at(box(0.64, 0.09, 0.72, "#C8452F", { line: 0 }), 0, -0.5, 0, cell); put(cell, 0);
    const cans = [-0.83, 0.83].map((k) => { const q = new T.Group(), m = solid(new T.CapsuleGeometry(0.14, 0.42, 8, 20), "#EFF2F3"); m.rotation.x = Math.PI / 2; at(m, 0, -0.2, 0.02, q); const b = drum(0.146, 0.1, "#3D7AB8", { line: 0 }); b.rotation.x = Math.PI / 2; at(b, 0, -0.2, 0.14, q); put(q, k); return q; });
    const pod = new T.Group(); at(box(0.34, 0.36, 0.52, white), 0, -0.21, 0, pod); at(box(0.345, 0.09, 0.525, "#E8672C", { line: 0 }), 0, -0.35, 0, pod); if (spec.pods !== false || spec.face !== false) put(pod, 0);
    const mid = new T.Group(); put(mid, 0); const look = spec.face === false ? null : stickerFace(mid, 0.6, 0, -0.24, 0.42);
    return (t, v) => {
      const flex = v.bend ?? 0.25, B = bendy(half, 30, flex + (v.flex ?? 0.02) * Math.sin(t * 2.3)), sink = spec.stay ? 0 : -0.42 * B.top, peel = clamp(v.peel || 0), L = clamp(v.lumps || 0), C = clamp(v.tanks ?? L);
      segs.forEach(({ h, u, top, flap }, i) => { const p = B.at(u); h.position.set(p.x, p.y + sink, 0); h.rotation.set((-(v.twist || 0) * Math.PI / 180) * u * u, 0, p.a); if (top) { const r = clamp(peel * 2.2 - U.hash(i, 3) * 1.1); top.position.set((U.hash(i, 4) - 0.5) * 2.4 * r, 0.034 + 2.6 * r * (0.5 + U.hash(i, 5)), -3.4 * r); top.rotation.set(r * 9 * (U.hash(i, 6) - 0.4), r * 5 * U.hash(i, 7), r * 7 * (U.hash(i, 8) - 0.5)); top.visible = r < 0.99; } if (flap) flap.rotation.x = Math.abs(u) > 0.67 ? 0 : clamp(v.flaps || 0) * 0.85; });
      props.forEach(({ b, k }, i) => { b.rotation.z = t * (v.spin ?? 17) * (k > 0 ? 1 : -1) + i; }); cell.visible = L > 0.02; cell.scale.setScalar(Math.max(0.02, ease.outBack(L, 1.4))); pod.visible = L < 0.5; cans.forEach((q) => { q.visible = C > 0.02; q.scale.setScalar(Math.max(0.02, ease.outBack(C, 1.4))); }); look?.(t, v.mood || "happy");
    };
  },
  // The sandwich, on its long board, middle at y 0. bend, hinge: as in `bendy`; hinge 1 is shut. pork: 0 to 1 drops the roast on. pumps: 0 to 1 puts a pumpkin on each end. wob: 0 to 1, the lettuce on the move. half. round: true is the heavy one, on a plate.
  sandwich(g, spec) {
    if (spec.round) { at(drum(1.15, 0.05, "#E9EEF0"), 0, 0.03, 0, g); for (const [y, r, h, c] of [[0.16, 0.92, 0.22, "#D9A05A"], [0.31, 0.98, 0.08, "#7DB04F"], [0.44, 0.9, 0.2, "#B5673E"], [0.58, 0.96, 0.07, "#F2C24A"], [0.68, 0.9, 0.14, "#B5673E"]]) at(drum(r, h, c), 0, y, 0, g); const lid = at(solid(new T.SphereGeometry(0.93, 40, 20, 0, 6.2832, 0, 1.5708), mat("#ffffff", { map: crustSkin() })), 0, 0.75, 0, g); lid.scale.y = 0.42; return; }
    const half = spec.half || 3.3, N = 16, segs = [];
    for (let i = -N; i <= N; i++) {
      const u = i / (N + 0.5), w = half / (N + 0.5), h = new T.Group(), k = Math.abs(i); g.add(h); at(box(w * 1.06, 0.045, 0.62, "#A5683C", { line: 0.01 }), 0, 0, 0, h); at(solid(new T.BoxGeometry(w * 1.04, 0.13, 0.5), mat("#ffffff", { map: crustSkin() }), { line: 0.01 }), 0, 0.09, 0, h);
      const leaf = at(solid(new T.SphereGeometry(w * 0.72, 12, 8), i % 2 ? "#7DB04F" : "#93C25F", { line: 0.008 }), 0, 0.17, 0, h); leaf.scale.set(1, 0.3, 1.75); at(box(w * 1.02, 0.035, 0.54, k % 3 ? "#D2452F" : "#F2C24A", { line: 0.006 }), 0, 0.2, 0, h);
      const lid = at(solid(new T.BoxGeometry(w * 1.04, 0.13, 0.5), mat("#ffffff", { map: crustSkin() }), { line: 0.01 }), 0, 0.29, 0, h); segs.push({ h, u, leaf, lid });
    }
    const roast = new T.Group(); g.add(roast); const meat = at(solid(new T.CapsuleGeometry(0.3, 0.55, 10, 26), "#A8562F"), 0, 0.3, 0, roast); meat.rotation.z = Math.PI / 2; for (let i = 0; i < 4; i++) at(solid(new T.TorusGeometry(0.305, 0.016, 8, 30), "#F1E3C2", { line: 0 }), -0.3 + i * 0.2, 0.3, 0, roast).rotation.y = Math.PI / 2;
    const gourds = [-0.93, 0.93].map((u) => { const q = new T.Group(); g.add(q); const p = new T.Group(); q.add(p); p.position.y = 0.6; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.2832; const l = at(solid(new T.SphereGeometry(0.16, 18, 14), i % 2 ? "#E8812C" : "#F0923C", { line: 0.01 }), Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13, p); l.scale.y = 1.35; } at(drum(0.035, 0.14, "#6B8A3E", { line: 0.007 }), 0, 0.25, 0, p); return { q, u }; });
    return (t, v) => {
      const B = bendy(half, 40, (v.bend || 0) + 0.015 * Math.sin(t * 2), clamp(v.hinge || 0)), pork = clamp(v.pork || 0), pm = clamp(v.pumps || 0), wob = clamp(v.wob || 0);
      segs.forEach(({ h, u, leaf, lid }, i) => { const p = B.at(u); h.position.set(p.x, p.y, 0); h.rotation.z = p.a; const s = wob * (0.35 + 0.65 * U.hash(i, 2)); leaf.position.z = 0.36 * s; leaf.position.y = 0.17 - 0.1 * s; lid.visible = !(pork > 0.02 && Math.abs(u) < 0.13); });
      roast.visible = pork > 0.02; roast.position.y = 1.9 * (1 - pork) ** 2; gourds.forEach(({ q, u }) => { const p = B.at(u); q.visible = pm > 0.02; q.position.set(p.x, p.y, 0); q.rotation.z = p.a; q.scale.setScalar(Math.max(0.02, ease.outBack(pm, 1.6))); });
    };
  },
  // Rough or smooth air, as white ribbons blowing along x. rough: 0 smooth to 1 tumbling. w, h, d: the space they fill. n, up: true blows them upwards instead.
  breeze(g, spec) {
    const n = spec.n || 9, w = spec.w || 7, H = spec.h || 2.4, D = spec.d || 1.4, all = Array.from({ length: n }, () => { const s = sheet3d(26, 1, new T.MeshBasicMaterial({ color: spec.color || "#ffffff", transparent: true, opacity: 0.85, side: T.DoubleSide })); s.mesh.castShadow = s.mesh.receiveShadow = false; s.mesh.frustumCulled = false; g.add(s.mesh); return s; });
    return (t, v) => { const r = clamp(v.rough || 0), on = clamp(v.on ?? 1); all.forEach((s, i) => { const L = 1.5 + 1.2 * U.hash(i, 1), sp = 1.6 + 1.3 * U.hash(i, 2), head = ((U.hash(i, 3) * (w + L) + t * sp) % (w + L)) - w / 2, y0 = (U.hash(i, 4) - 0.5) * H, z0 = (U.hash(i, 5) - 0.5) * D; s.mesh.visible = on > 0.05; s.set((a, b) => { const x = clamp(head - L * a, -w / 2, w / 2), c = r * 0.34 * Math.sin(a * 9 + t * 4 + i * 2) * (0.3 + a), k = 0.035 * on * Math.sin(Math.PI * clamp(a * 1.02)) * (b - 0.5) * 2; const y = y0 + c + 0.05 * Math.sin(a * 4 + i) + k; return spec.up ? [y, x, z0] : [x, y, z0]; }); }); };
  },
  // A round dial on a post. value and limit: 0 to 1 round the face. text under the middle. blank: true is a hole in the panel where a dial should be.
  dial(g, spec) {
    const r = spec.r || 0.8; if (spec.blank) { at(box(r * 2.5, r * 2.5, 0.12, "#8FA0A8"), 0, 0, -0.08, g); const hole = at(new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ color: "#1B1C22" })), 0, 0, 0, g); hole.position.z = -0.012; for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832; at(box(0.12, 0.03, 0.01, "#FFFDF4", { line: 0, cast: false }), Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, 0, g).rotation.z = a + Math.PI / 2; } for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const q = drum(0.05, 0.05, "#5E626C", { line: 0.006 }); q.rotation.x = Math.PI / 2; at(q, x * r * 1.08, y * r * 1.08, 0, g); } if (spec.text) at(lettering(spec.text, r * 1.7, r * 0.6, { size: 24, color: "#FFFDF4" }), 0, 0, 0.004, g); return; }
    const rim = drum(r * 1.08, 0.14, "#5E626C"); rim.rotation.x = Math.PI / 2; at(rim, 0, 0, -0.08, g); const limit = spec.limit ?? 0.72, A = (k) => (225 - 270 * k) * Math.PI / 180;
    at(picture3d((c, w, h) => { const R = w / 2; blob(c, R, R, R - 4, R - 4, "#FFFDF6", 5); c.lineCap = "butt"; c.lineWidth = R * 0.16; for (const [a, b, col] of [[0, limit, "#7DB04F"], [limit, 1, "#E3170A"]]) { c.beginPath(); c.arc(R, R, R * 0.76, -A(a), -A(b)); c.strokeStyle = col; c.stroke(); } c.lineCap = "round"; for (let i = 0; i <= 10; i++) { const a = A(i / 10); stroke2(c, [[R + Math.cos(a) * R * 0.6, R - Math.sin(a) * R * 0.6], [R + Math.cos(a) * R * 0.5, R - Math.sin(a) * R * 0.5]], INK, 5); } if (spec.text) { c.fillStyle = INK; c.font = `${Math.round(R * 0.17)}px Bungee`; c.textAlign = "center"; spec.text.split("\n").forEach((l, i) => c.fillText(l, R, R * 1.5 + i * R * 0.19, R * 1.1)); } }, `dial-${spec.text}-${limit}`, r * 2, r * 2, 320, { cast: false }), 0, 0, 0.004, g);
    const n = new T.Group(); n.position.z = 0.03; g.add(n); at(box(r * 0.72, 0.05, 0.03, "#C8321E", { line: 0.008 }), r * 0.28, 0, 0, n); const cap = drum(0.09, 0.06, INK, { line: 0 }); cap.rotation.x = Math.PI / 2; at(cap, 0, 0, 0.02, g); return (t, v) => { n.rotation.z = A(clamp((v.value || 0) + 0.008 * Math.sin(t * 9))); };
  },
  // A deckchair. shut: 0 to 1, folding up with you in it.
  deckchair(g) {
    const wood = "#D9A66A", a = new T.Group(), b = new T.Group(); a.position.y = b.position.y = 0.42; g.add(a, b); for (const z of [-0.32, 0.32]) { at(box(1.5, 0.06, 0.05, wood, { line: 0.01 }), 0.08, 0, z, a); at(box(1.05, 0.06, 0.05, "#C98A4E", { line: 0.01 }), 0, 0, z * 0.86, b); } for (const x of [-0.65, 0.8]) at(box(0.06, 0.06, 0.66, wood, { line: 0.01 }), x, 0, 0, a);
    const s = sheet3d(20, 2, new T.MeshLambertMaterial({ side: T.DoubleSide, map: paint2d("deck-cloth", 256, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#FBF4E4" : "#2F6FB5"; c.fillRect(0, i * 32, 256, 32); } }) })); g.add(s.mesh);
    return (t, v) => { const k = clamp(v.shut || 0), A = lerp(0.85, 0.08, k), P = [0.8 * Math.cos(A), 0.42 + 0.8 * Math.sin(A)], Q = [-0.5 * Math.cos(lerp(0.5, 0.06, k)) - 0.15, 0.42 + 0.2 * (1 - k)]; a.rotation.z = A; b.rotation.z = -lerp(0.62, 0.02, k); s.set((u, w) => [lerp(P[0], Q[0], u), lerp(P[1], Q[1], u) - 0.34 * (1 - k * 0.8) * Math.sin(Math.PI * u), (w - 0.5) * 0.56]); };
  },
  // A torch that is also a tin opener. on: 0 to 1.
  torchopener(g) {
    at(lying(drum(0.15, 1.3, "#C8321E")), 0, 0, 0, g); for (const x of [-0.35, -0.2, -0.05]) at(lying(drum(0.157, 0.05, "#8E1F12", { line: 0 })), x, 0, 0, g); const head = solid(new T.CylinderGeometry(0.27, 0.16, 0.34, 32), "#F2C24A"); head.rotation.z = -Math.PI / 2; at(head, 0.8, 0, 0, g); at(lying(drum(0.22, 0.03, "#FFF6CF")), 0.98, 0, 0, g);
    at(box(0.5, 0.16, 0.05, "#C9D3D6"), -0.85, 0, 0, g); const w = drum(0.16, 0.06, "#AEB9BE", { sides: 14 }); w.rotation.x = Math.PI / 2; at(w, -1.05, 0.12, 0.05, g); const e = at(box(0.42, 0.07, 0.05, "#C9D3D6"), -1.02, -0.14, 0.09, g); e.rotation.z = 0.5; const beam = at(new T.Mesh(new T.ConeGeometry(0.9, 2.4, 40, 1, true), glow("#FFF1A8", 0.4)), 2.18, 0, 0, g); beam.rotation.z = Math.PI / 2;
    return (t, v) => { beam.visible = (v.on || 0) > 0.05; beam.material.opacity = 0.42 * clamp(v.on || 0); };
  },
  // A small helicopter, seen from the side. The person in the door is a dot.
  chopper(g) {
    const c = "#3D7AB8"; const b = at(solid(new T.SphereGeometry(0.6, 32, 22), c), 0, 0, 0, g); b.scale.set(1.25, 0.9, 0.85); const w = at(solid(new T.SphereGeometry(0.5, 28, 18), "#BFE3EE"), 0.36, 0.06, 0, g); w.scale.set(0.95, 0.8, 0.9); const tail = at(box(1.7, 0.16, 0.14, c), -1.4, 0.16, 0, g); tail.rotation.z = 0.04; at(box(0.3, 0.55, 0.05, "#F2C24A"), -2.2, 0.36, 0, g); for (const z of [-0.34, 0.34]) { at(box(1.5, 0.05, 0.05, "#5E626C"), 0.05, -0.74, z, g); for (const x of [-0.4, 0.45]) at(box(0.04, 0.26, 0.04, "#5E626C", { line: 0.006 }), x, -0.6, z, g); }
    at(drum(0.05, 0.24, "#5E626C"), 0, 0.62, 0, g); const r = new T.Group(); r.position.y = 0.76; g.add(r); at(box(3.6, 0.03, 0.14, "#4A4C55", { line: 0.006 }), 0, 0, 0, r); const q = new T.Group(); q.position.set(-2.25, 0.36, 0.06); g.add(q); at(box(0.6, 0.05, 0.02, "#4A4C55", { line: 0 }), 0, 0, 0, q); return (t) => { r.rotation.y = t * 21; q.rotation.z = t * 25; };
  },
  // A desk fan. on: 0 to 1.
  deskfan(g) { at(drum(0.26, 0.06, "#5E7079"), 0, 0.03, 0, g); at(drum(0.04, 0.6, "#5E7079"), 0, 0.33, 0, g); const h = new T.Group(); h.position.set(0, 0.85, 0); g.add(h); const m = drum(0.12, 0.26, "#5E7079"); m.rotation.x = Math.PI / 2; at(m, 0, 0, -0.1, h); const b = new T.Group(); b.position.z = 0.08; h.add(b); for (let i = 0; i < 3; i++) { const q = new T.Group(); q.rotation.z = (i * 6.2832) / 3; b.add(q); at(box(0.16, 0.32, 0.015, "#8FC1BC", { line: 0.006 }), 0, 0.18, 0, q).rotation.y = 0.35; } for (const r of [0.4, 0.27, 0.13]) at(solid(new T.TorusGeometry(r, 0.012, 8, 40), "#DDE2E4", { line: 0.004 }), 0, 0, 0.14, h); return (t, v) => { b.rotation.z = -t * 19 * (v.on ?? 1); h.rotation.y = 0.45 * Math.sin(t * 0.8); }; },
  // A long roll of carpet, for a row of people to carry. w: metres.
  carpetroll(g, spec) { const w = spec.w || 6; at(lying(drum(0.2, w, "#B5452F")), 0, 0, 0, g); for (let i = 0; i < Math.round(w / 0.5); i++) at(lying(drum(0.203, 0.06, i % 2 ? "#F2C24A" : "#2F4A6B", { line: 0 })), -w / 2 + 0.25 + i * 0.5, 0, 0, g); for (const k of [-1, 1]) for (const r of [0.16, 0.1, 0.04]) { const q = at(solid(new T.TorusGeometry(r, 0.012, 6, 30), "#7A2A1C", { line: 0 }), k * (w / 2 + 0.01), 0, 0, g); q.rotation.y = Math.PI / 2; } },
  // A mattress on its edge. bend: 0 to 1, stuck round a corner.
  mattress(g) { const s = Array.from({ length: 9 }, (_, i) => { const h = new T.Group(); g.add(h); at(box(0.26, 1.3, 0.26, i % 2 ? "#F6F0E2" : "#A9C4D6", { line: 0.012 }), 0, 0.65, 0, h); return h; }); return (t, v) => { const B = bendy(1.1, 20, 1.3 * (v.bend || 0)); s.forEach((h, i) => { const p = B.at((i - 4) / 4.5); h.position.set(p.x, 0, -p.y); h.rotation.y = p.a; }); }; },
});

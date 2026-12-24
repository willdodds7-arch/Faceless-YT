// Solid things for the 3D stage. MODELS[name](group, options, s) builds one at the group's origin, in metres, and may return update(t, values).
const GOLD = "#F2B530", RIG = "#EEF0EA", PLATE = "#4C88C4";

const foil = () => paint2d("foil", 512, 1024, (c) => { // The gold blankets with orange triangles, as in the photographs.
  c.fillStyle = "#F0B42C"; c.fillRect(0, 0, 512, 1024);
  for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) {
    const x = q * 256 + 128, y = r * 256 + 128; c.save(); c.translate(x, y);
    for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, -12); c.lineTo(88, -104); c.lineTo(-88, -104); c.closePath(); c.fillStyle = k % 2 ? "#D9702A" : "#F7E3B0"; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); }
    c.restore(); c.lineWidth = 9; c.strokeStyle = "#9A6414"; c.strokeRect(q * 256, r * 256, 256, 256);
  }
  for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(255,244,190,${0.1 + 0.3 * U.hash(i, 3)})`; c.lineWidth = 2 + 4 * U.hash(i, 4); c.beginPath(); const x = U.hash(i, 1) * 512, y = U.hash(i, 2) * 1024; c.moveTo(x, y); c.lineTo(x + 50 * (U.hash(i, 5) - 0.5), y + 60 * U.hash(i, 6)); c.stroke(); }
});
const cells = () => paint2d("cells", 512, 1024, (c) => { c.fillStyle = "#2B2C4E"; c.fillRect(0, 0, 512, 1024); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x + y) % 3 ? "#34376A" : "#3F4480"; c.fillRect(x * 64 + 4, y * 64 + 4, 56, 56); } c.fillStyle = "rgba(255,255,255,0.14)"; for (const x of [60, 210]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 90, 0); c.lineTo(x + 290, 1024); c.lineTo(x + 200, 1024); c.fill(); } });

// A sticker face, so the satellite can have feelings about this. mood: happy, calm, worried, scared, out, love
function faceSticker(c, mood, t) {
  c.clearRect(0, 0, 256, 200); c.lineCap = c.lineJoin = "round"; c.fillStyle = "#FFFDF4"; c.beginPath(); c.roundRect(10, 10, 236, 180, 70); c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
  const shut = (t % 3.1) < 0.12, y = 82;
  for (const x of [84, 172]) {
    if (mood === "out") { for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x - 17, y - 17 * k); c.lineTo(x + 17, y + 17 * k); c.lineWidth = 11; c.stroke(); } } else if (shut || mood === "calm") { c.beginPath(); c.arc(x, y - 6, 18, 0.35, 2.8); c.lineWidth = 9; c.stroke(); } else if (mood === "love") { c.fillStyle = "#D93A32"; c.beginPath(); c.moveTo(x, y + 20); c.bezierCurveTo(x - 40, y - 8, x - 14, y - 34, x, y - 10); c.bezierCurveTo(x + 14, y - 34, x + 40, y - 8, x, y + 20); c.fill(); } else {
      const big = mood === "scared" ? 1.35 : 1; c.fillStyle = INK; c.beginPath(); c.ellipse(x, y, 15 * big, 20 * big, 0, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x - 5, y - 8, 6, 0, 7); c.fill();
      if (mood !== "happy") { const k = x < 128 ? 1 : -1; c.beginPath(); c.moveTo(x - 22 * k, y - 28); c.lineTo(x + 18 * k, y - 44); c.lineWidth = 8; c.stroke(); }
    }
  }
  c.beginPath(); c.lineWidth = 9;
  if (mood === "happy" || mood === "calm" || mood === "love") c.arc(128, 118, 32, 0.35, 2.8); else if (mood === "worried") { c.moveTo(98, 146); c.quadraticCurveTo(113, 130, 128, 144); c.quadraticCurveTo(143, 156, 158, 140); } else if (mood === "scared") { c.fillStyle = "#4A1B1E"; c.ellipse(128, 143, 21, 25, 0, 0, 7); c.fill(); } else c.arc(128, 166, 28, 3.5, 5.9);
  c.stroke();
}

function buildSatellite(g, spec, s) {
  const white = "#EDEBE2", dark = "#3A3A52";
  at(drum(0.5, 0.2, "#C9CED0"), 0, 0.1, 0, g); at(drum(0.56, 0.05, "#AEB6BA"), 0, 0.025, 0, g);
  at(box(1.02, 0.62, 0.96, dark), 0, 0.52, 0, g);
  for (const [x, y, z, w, h, d, c] of [[-0.3, 0.5, 0.5, 0.32, 0.34, 0.12, white], [0.08, 0.6, 0.5, 0.26, 0.26, 0.14, "#C97A35"], [0.36, 0.44, 0.5, 0.22, 0.3, 0.12, "#D9DDDC"], [-0.02, 0.33, 0.51, 0.24, 0.14, 0.1, GOLD], [0.54, 0.55, 0.1, 0.12, 0.4, 0.4, white], [0.54, 0.45, -0.28, 0.1, 0.26, 0.22, "#C97A35"]]) at(box(w, h, d, c), x, y, z, g);
  const gold = mat("#ffffff", { map: foil() }), side = mat(GOLD), body = solid(new T.BoxGeometry(0.88, 1.62, 0.8), [side, side, side, side, gold, gold]); at(body, 0, 1.64, 0, g);
  at(solid(new T.BoxGeometry(0.2, 1.8, 0.92), mat("#ffffff", { map: cells() })), -0.56, 1.58, 0, g);
  for (const [y, c] of [[2.1, "#C23A2C"], [1.72, "#F4F1E8"], [1.34, "#C23A2C"]]) at(box(0.26, 0.24, 0.42, c), 0.58, y, 0.12, g);
  for (const [x, w, h, c] of [[-0.3, 0.3, 0.3, "#D9762B"], [0.08, 0.34, 0.36, "#D9762B"], [0.4, 0.2, 0.22, "#B9C1C4"]]) { at(box(w, h, 0.5, c), x, 2.45 + h / 2, 0.02, g); }
  const mast = at(drum(0.025, 0.36, "#C9CED0", { line: 0.01 }), -0.05, 2.98, -0.12, g), dish = at(solid(new T.SphereGeometry(0.2, 24, 10, 0, 6.3, 0, 1.15), "#F4F1E8"), -0.05, 3.1, -0.12, g); dish.material.side = T.DoubleSide; mast.castShadow = true;
  for (let i = 0; i < 5; i++) at(drum(0.02, 0.5, i % 2 ? "#C23A2C" : "#D8D2C2", { line: 0.007, sides: 8 }), -0.36 + i * 0.18, 0.92, 0.46, g).rotation.z = 0.25 * (i % 2 ? 1 : -1);
  if (spec.part) at(box(0.32, 0.28, 0.46, "#55B36B"), 0.62, 1.34, 0.12, g); // The one instrument the whole job was about.
  if (spec.face !== false) {
    const c = G.makeCanvas(256, 200), tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const m = flat(tx, 0.62, 0.48, { cast: false }); at(m, 0.02, 1.86, 0.412, g); let last = "";
    return (t, mood) => { const k = `${mood}|${(t % 3.1) < 0.12}`; if (k !== last) { faceSticker(c.getContext("2d"), mood, t); tx.needsUpdate = true; last = k; } };
  }
}

// A ring of holes, some or all filled. Holes are cut into the picture; bolts are solid. `out` counts bolts removed, one after another.
function buildPlate(g, { holes = 24, r = 0.72, ring = 0.61, bolts = 24, color = PLATE, hole = 0.03, thick = 0.09, inner = 0.3, mark = false } = {}) {
  const face = paint2d(`plate-${holes}-${ring}-${r}-${color}-${mark}-${inner}`, 1024, 1024, (c) => {
    const k = 512 / r; c.fillStyle = color; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512);
    for (let i = 0; i < 500; i++) { c.strokeStyle = `rgba(255,255,255,${0.05 * U.hash(i, 2)})`; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 20 + U.hash(i, 1) * 490, U.hash(i, 3) * 6, U.hash(i, 3) * 6 + 0.6); c.stroke(); }
    c.lineWidth = 6; c.strokeStyle = darker(color, 0.7); for (const q of [inner * 1.45, ring * 0.86]) { c.beginPath(); c.arc(0, 0, q * k, 0, 7); c.stroke(); }
    c.fillStyle = "#23262E"; c.beginPath(); c.arc(0, 0, inner * k, 0, 7); c.fill();
    for (let i = 0; i < holes; i++) { const a = (i / holes) * Math.PI * 2, x = Math.cos(a) * ring * k, y = Math.sin(a) * ring * k; if (mark) { c.beginPath(); c.arc(x, y, hole * k * 2, 0, 7); c.fillStyle = "#FFE14A"; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); } c.beginPath(); c.arc(x, y, hole * k * 1.12, 0, 7); c.fillStyle = "#15171C"; c.fill(); c.lineWidth = 7; c.strokeStyle = darker(color, 0.62); c.stroke(); }
  });
  const top = mat("#ffffff", { map: face }), edge = mat(color), disc = solid(new T.CylinderGeometry(r, r, thick, 72), [edge, top, edge]); at(disc, 0, thick / 2, 0, g);
  const set = [];
  if (bolts) for (let i = 0; i < holes; i++) { const a = (i / holes) * Math.PI * 2, b = new T.Group(); at(solid(new T.CylinderGeometry(hole * 1.55, hole * 1.55, hole * 1.3, 6), "#F6C042", { line: 0.008 }), 0, hole * 0.65, 0, b); at(drum(hole * 0.72, hole * 5, "#D8D2C2", { line: 0.006, sides: 14 }), 0, -hole * 2.5, 0, b); b.userData = { x: Math.cos(a) * ring, z: Math.sin(a) * ring }; b.position.set(b.userData.x, thick, b.userData.z); g.add(b); set.push(b); }
  return (count, every = 1) => set.forEach((b, i) => { // `count` bolts are home. The next one is on its way.
    const order = every === 2 ? (i % 2 ? 99 : i / 2) : i, u = clamp(count - order); b.visible = u > 0.02; b.position.y = thick + (1 - ease.outCubic(u)) * 0.5; b.rotation.y = (1 - u) * 9; b.scale.setScalar(Math.min(1, u * 3));
  });
}

const MODELS = {
  satellite(g, spec, s) { const face = buildSatellite(g, spec, s); return (t, v) => face?.(t, v.mood || "happy"); },
  // The turnover cart. tilt: degrees. bolts: how many of the 24 are in. sat: false, or true with `mood`. slide: metres along the plate.
  // joint: how many of the 44 small bolts hold the satellite to the plate. fall: 0 on the cart, 1 on the floor. turn: the satellite turning on the plate, in degrees. sit: metres above the plate.
  cart(g, spec, s) {
    const frame = new T.Group(); g.add(frame);
    for (const z of [-0.52, 0.52]) at(box(2.7, 0.15, 0.13, RIG), 0.1, 0.42, z, frame);
    for (const x of [-1.15, -0.35, 0.55, 1.35]) at(box(0.13, 0.13, 1.04, RIG), x, 0.42, 0, frame);
    for (const x of [-1.05, 1.25]) for (const z of [-0.5, 0.5]) { const w = at(drum(0.15, 0.1, "#3A3A40"), x, 0.16, z, frame); w.rotation.x = Math.PI / 2; at(drum(0.06, 0.12, "#C9CED0", { line: 0.006 }), x, 0.16, z, frame).rotation.x = Math.PI / 2; at(box(0.12, 0.18, 0.2, "#C9CED0"), x, 0.33, z, frame); }
    at(box(0.9, 0.2, 0.7, "#D8DCD6"), -0.1, 0.56, 0, frame); for (const z of [-0.45, 0.45]) at(box(0.2, 0.42, 0.12, "#F2C24A"), 0.7, 0.68, z, frame);
    const post = at(drum(0.05, 0.7, "#C9CED0"), -1.15, 0.8, 0, frame), grip = at(drum(0.035, 0.9, "#F2C24A"), -1.15, 1.15, 0, frame); grip.rotation.x = Math.PI / 2; post.castShadow = true;
    const hinge = new T.Group(); hinge.position.set(0.7, 0.82, 0); g.add(hinge); const arm = new T.Group(); arm.position.set(-0.7, 0, 0); hinge.add(arm);
    at(box(1.3, 0.08, 0.86, "#D8DCD6"), 0, 0.02, 0, arm);
    buildPlate(at(new T.Group(), 0, 0, 0, arm), { bolts: 0, color: "#D8DCD6", thick: 0.055, r: 0.7 }); const plate = new T.Group(); g.add(plate); if (spec.plate === false) plate.visible = false; const bolts = spec.plate === false ? null : buildPlate(plate, { bolts: spec.bolts === undefined ? 0 : 24, mark: spec.mark });
    const seat = new T.Group(); seat.position.y = 0.15; arm.add(seat); const sat = new T.Group(); let face; if (spec.sat !== false) { face = buildSatellite(sat, spec, s); g.add(sat); }
    const joint = []; if (spec.joint !== undefined && spec.sat !== false) for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2, b = at(solid(new T.CylinderGeometry(0.02, 0.02, 0.05, 6), "#F6C042", { line: 0.007 }), Math.cos(a) * 0.535, 0.07, Math.sin(a) * 0.535, sat); joint.push(b); }
    // Slings from the crane, while the satellite hangs over the plate.
    const sling = new T.Group(); if (spec.sat !== false) { g.add(sling); for (const x of [-0.42, 0.42]) { const l = at(drum(0.018, 1.5, "#3A3A40", { line: 0.006, sides: 8 }), x / 2, 3.45, 0, sling); l.rotation.z = Math.atan2(x, 1.45); } at(solid(new T.TorusGeometry(0.1, 0.035, 10, 20, 4.8), "#C8321E"), 0, 4.2, 0, sling); at(drum(0.025, 6, "#3A3A40", { line: 0.006, sides: 8 }), 0, 7.3, 0, sling); }
    if (spec.redtag) { const tag = picture3d((c) => { c.fillStyle = "#C8321E"; c.lineWidth = 3; c.strokeStyle = INK; c.beginPath(); c.roundRect(2, 2, 34, 52, 5); c.fill(); c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.arc(19, 10, 4, 0, 7); c.fill(); c.font = "9px Bungee"; c.textAlign = "center"; c.fillText("DO", 19, 26); c.fillText("NOT", 19, 36); c.fillText("USE", 19, 46); }, "redtag", 0.38, 0.56, 500, { double: true }); const hang = new T.Group(); hang.position.set(-0.55, 0.8, 0.6); at(tag, 0, -0.3, 0, hang); hang.scale.setScalar(spec.redtag); frame.add(hang); g.userData.tag = hang; }
    const m = new T.Matrix4(), pos = new T.Vector3(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), lying = new T.Quaternion().setFromEuler(new T.Euler(0, 0, -Math.PI / 2 - 0.075));
    return (t, v) => {
      hinge.rotation.z = (-(v.tilt || 0) * Math.PI) / 180; if (spec.bolts !== undefined) bolts(v.bolts); if (g.userData.tag) g.userData.tag.rotation.z = 0.09 * Math.sin(t * 2.6);
      seat.position.set(v.slide || 0, 0.15 + (v.sit || 0), 0); seat.rotation.y = ((v.turn || 0) * Math.PI) / 180; hinge.updateMatrixWorld(true); g.updateMatrixWorld(true);
      const under = seat.matrixWorld.clone().premultiply(m.copy(g.matrixWorld).invert()); under.multiply(new T.Matrix4().makeTranslation(0, -0.09 - (v.sit || 0), 0)).decompose(plate.position, plate.quaternion, one);
      if (spec.sat === false) return;
      face?.(t, v.mood || "happy");
      m.copy(g.matrixWorld).invert().multiply(seat.matrixWorld).decompose(pos, q, one); const f = clamp(v.fall || 0);
      if (f > 0) { // Off the edge, over, and down with one bounce.
        const drop = ease.inQuad(Math.min(1, f / 0.62)), after = clamp((f - 0.62) / 0.38), hop = Math.sin(after * Math.PI) * 0.1 * (1 - after); q.slerp(lying, Math.min(1, drop * 1.0)); pos.set(lerp(pos.x, 1.72, ease.outQuad(Math.min(1, f / 0.62))), lerp(pos.y, 0.73, drop) + hop, lerp(pos.z, 0.05, drop)); if (after) q.multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, 0.05 * Math.sin(after * 9) * (1 - after))));
      }
      sat.position.copy(pos); sat.quaternion.copy(q); if (f > 0) { plate.quaternion.copy(q); plate.position.set(0, -0.09, 0).applyQuaternion(q).add(pos); } // The plate goes with the satellite: nothing holds either of them to the cart.
      joint.forEach((b, i) => { const u = clamp((v.joint || 0) - i); b.visible = u > 0; b.position.y = 0.07 + 0.25 * (1 - u); }); sling.visible = (v.sit || 0) > 0.02; sling.position.copy(pos);
    };
  },
  // The plate on its own, for looking at closely. bolts, holes, every (2 fills every second hole), mark (paint round each hole).
  plate(g, spec) { const set = buildPlate(g, { holes: spec.holes, bolts: spec.bolts === undefined ? 0 : 24, color: spec.color, mark: spec.mark, ring: spec.ring, hole: spec.hole, inner: spec.inner }); return (t, v) => { if (spec.bolts !== undefined) set(v.bolts, spec.every || 1); }; },
  cloth(g) { const tx = paint2d("cloth", 512, 400, (c) => { shapePath(c, [[30, 70], [180, 26], [340, 40], [486, 90], [470, 250], [492, 356], [330, 372], [170, 356], [40, 378], [52, 220]]); inked(c, "#A9D3E6", 17); for (const [x, y] of [[120, 90], [230, 200], [360, 110], [140, 270], [380, 270]]) { curve(c, [[x - 40, y - 22], [x, y], [x + 46, y - 14]], "#6FA6BF", 9); curve(c, [[x - 30, y + 18], [x + 10, y + 34]], "#DDF1F8", 9); } }), geo = new T.PlaneGeometry(0.95, 0.74, 18, 14), q = geo.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 0.05 + 0.035 * Math.sin(q.getX(i) * 13 + q.getY(i) * 5) + 0.025 * Math.sin(q.getY(i) * 15)); geo.computeVertexNormals(); const m = new T.Mesh(geo, new T.MeshLambertMaterial({ map: tx, transparent: true, alphaTest: 0.1, side: T.DoubleSide })); m.castShadow = true; m.rotation.x = -Math.PI / 2; g.add(m); },
  bolt(g) { at(solid(new T.CylinderGeometry(0.1, 0.1, 0.09, 6), "#F6C042"), 0, 0.42, 0, g); at(drum(0.05, 0.4, "#D8D2C2"), 0, 0.2, 0, g); for (let i = 0; i < 6; i++) at(solid(new T.TorusGeometry(0.052, 0.008, 6, 20), "#A9A294", { line: 0 }), 0, 0.05 + i * 0.045, 0, g).rotation.x = Math.PI / 2; },
  bag(g, spec) { at(solid(new T.SphereGeometry(0.26, 24, 16), "#B98A5E"), 0, 0.24, 0, g).scale.set(1, 1.05, 0.8); at(drum(0.07, 0.14, "#B98A5E", { top: 0.13 }), 0, 0.54, 0, g); at(drum(0.085, 0.04, "#C8321E"), 0, 0.5, 0, g); at(picture3d((c, w, h) => { c.font = `${spec.text ? 26 : 30}px Bungee`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = INK; c.fillText(spec.text || "24", w / 2, h / 2); }, `bag-${spec.text || 24}`, 0.5, 0.36, 400, { cast: false }), 0, 0.24, 0.215, g); },
  crate(g, spec) { at(box(spec.w || 0.6, spec.h || 0.5, spec.d || 0.5, spec.color || "#B98A5E"), 0, (spec.h || 0.5) / 2, 0, g); },
  // A printed sheet, photo or card. Lies flat with rx: -90. `draw` names a drawing in CARDS; or `asset` shows a real photograph.
  card(g, spec, s) {
    const w = spec.w || 1, img = spec.asset && picture(s, spec), h = spec.h || (img ? (w * img.height) / img.width : w * 1.3), rim = spec.asset ? 0.035 * Math.max(w, h) : 0;
    const back = new T.Mesh(new T.BoxGeometry(w + rim * 2, h + rim * 2, 0.012), mat("#FFFDF6")); back.castShadow = back.receiveShadow = true; g.add(back);
    if (img) { const tx = new T.Texture(img); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; tx.needsUpdate = true; const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: tx })); p.position.z = 0.0075; p.receiveShadow = true; g.add(p); return; }
    const res = Math.min(900, 1500 / Math.max(w, h)), c = G.makeCanvas(Math.round(w * res), Math.round(h * res)), tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: tx, transparent: true })); p.position.z = 0.0075; p.receiveShadow = true; g.add(p);
    if (!CARDS[spec.draw]) throw new Error(`scene ${s.id}: no card called ${spec.draw}`);
    let last = -1; return (t, v) => { const beat = Math.floor(t * 15); if (beat === last) return; last = beat; const x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.lineCap = x.lineJoin = "round"; const k = c.width / 600; x.scale(k, k); const keep = ledger; ledger = null; CARDS[spec.draw](x, v, 600, c.height / k, s); ledger = keep; tx.needsUpdate = true; };
  },
  // A flat drawing standing up: any prop from scenes/props*.js, cut out of card. `art` is its name, `w` and `h` its size in metres, `box` the part of the drawing to show.
  cutout(g, spec, s) {
    const [x0, y0, x1, y1] = spec.box || [-200, -300, 200, 100], w = spec.w || 1, h = spec.h || (w * (y1 - y0)) / (x1 - x0), res = Math.min(700, 1400 / Math.max(w, h)), c = G.makeCanvas(Math.round(w * res), Math.round(h * res)), e = G.makeCanvas(c.width, c.height), tx = new T.CanvasTexture(e); tx.colorSpace = T.SRGBColorSpace; const m = flat(tx, w, h, { double: true }); m.position.y = h / 2; g.add(m); let last = -1;
    return (t, v) => { const beat = spec.still ? 0 : Math.floor(t * 12); if (beat === last) return; last = beat; const k = c.width / (x1 - x0), x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); x.lineCap = x.lineJoin = "round"; const keep = ledger; ledger = null; (ART[spec.art] || PROPS[spec.art])({ ...s, ctx: x, t }, v, s.start, 7); ledger = keep; const q = e.getContext("2d"), r = 5 * k; q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, e.width, e.height); for (let i = 0; i < 10; i++) q.drawImage(c, Math.cos(i * 0.628) * r, Math.sin(i * 0.628) * r); q.globalCompositeOperation = "source-in"; q.fillStyle = "#FFFDF7"; q.fillRect(0, 0, e.width, e.height); q.globalCompositeOperation = "source-over"; q.drawImage(c, 0, 0); tx.needsUpdate = true; };
  },
  dust(g, spec) { // A puff where something lands, from `at`.
    const m = [], tx = paint2d("puff", 128, 128, (c) => { const r = c.createRadialGradient(64, 64, 8, 64, 64, 62); r.addColorStop(0, "rgba(250,244,230,0.95)"); r.addColorStop(0.7, "rgba(240,232,214,0.6)"); r.addColorStop(1, "rgba(240,232,214,0)"); c.fillStyle = r; c.fillRect(0, 0, 128, 128); });
    for (let i = 0; i < 16; i++) { const p = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); g.add(p); m.push(p); }
    return (t, v, from) => m.forEach((p, i) => { const u = Math.max(0, t - from), a = U.hash(i, 5) * 6.28, d = (spec.r || 1.4) * (1 - Math.exp(-u * 2.4)) * (0.4 + 0.7 * U.hash(i, 6)); p.position.set(Math.cos(a) * d * 1.4, 0.1 + 0.4 * U.hash(i, 7) * Math.min(1, u * 2), Math.sin(a) * d * 0.6); p.scale.setScalar(0.35 + 0.7 * u * (0.5 + U.hash(i, 8))); p.material.opacity = clamp(0.9 - u * 0.7); });
  },
};

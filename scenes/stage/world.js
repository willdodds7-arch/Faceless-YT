// The 3D stage: a small paper theatre with real cameras, light and shadow. A `stage` scene names a set, props, a cast and camera shots.
// Everything is worked out from the time alone, so any frame can be drawn on its own.
let T = null; // three.js, loaded once by startStage().
const Stage = { renderer: null, now: null, textures: new Map() };

async function startStage() {
  if (T) return;
  T = await import("../../node_modules/three/build/three.module.js");
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(G.W, G.H, false); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setClearColor(0, 0);
  Stage.renderer = r;
}

// ---- materials ----
function paint2d(key, w, h, draw) { // A drawing kept as a texture.
  if (!Stage.textures.has(key)) {
    const c = G.makeCanvas(w, h), ctx = c.getContext("2d"); ctx.lineCap = ctx.lineJoin = "round"; draw(ctx, w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; Stage.textures.set(key, t);
  }
  return Stage.textures.get(key);
}
const grain = () => paint2d("grain", 256, 256, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${U.hash(i, 9) > 0.5 ? "60,40,20" : "255,255,255"},0.07)`; c.fillRect(U.hash(i, 1) * 256, U.hash(i, 2) * 256, 1 + 3 * U.hash(i, 3), 1 + 2 * U.hash(i, 4)); } });
const mat = (color, o = {}) => new T.MeshLambertMaterial({ color, map: grain(), ...o });
const inkMat = (color = INK) => new T.MeshBasicMaterial({ color, side: T.BackSide });

// A shape with an ink line round it, so solid things sit beside the drawn ones.
function solid(geometry, material, { line = 0.014, cast = true, receive = true } = {}) {
  const mesh = new T.Mesh(geometry, typeof material === "string" ? mat(material) : material);
  mesh.castShadow = cast; mesh.receiveShadow = receive;
  if (line) {
    const g = geometry.clone(), p = g.attributes.position, n = g.attributes.normal, sums = new Map(), id = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e4)).join();
    for (let i = 0; i < p.count; i++) { const s = sums.get(id(i)) || new Map(); s.set([n.getX(i), n.getY(i), n.getZ(i)].map((v) => v.toFixed(2)).join(), [n.getX(i), n.getY(i), n.getZ(i)]); sums.set(id(i), s); }
    const keys = Array.from({ length: p.count }, (_, i) => id(i));
    keys.forEach((k, i) => { let x = 0, y = 0, z = 0; for (const v of sums.get(k).values()) { x += v[0]; y += v[1]; z += v[2]; } const l = Math.max(1, Math.hypot(x, y, z)) / Math.min(1.5, Math.hypot(x, y, z) || 1); p.setXYZ(i, p.getX(i) + (x / l) * line, p.getY(i) + (y / l) * line, p.getZ(i) + (z / l) * line); });
    const hull = new T.Mesh(g, inkMat()); hull.raycast = () => {}; mesh.add(hull);
  }
  return mesh;
}
const box = (w, h, d, m, o) => solid(new T.BoxGeometry(w, h, d), m, o);
const drum = (r, h, m, o = {}) => solid(new T.CylinderGeometry(o.top ?? r, r, h, o.sides || 40), m, o);
const at = (mesh, x, y, z, parent) => { mesh.position.set(x, y, z); if (parent) parent.add(mesh); return mesh; };
// A flat cut-out: a drawing with see-through edges.
function flat(texture, w, h, { lit = true, cast = true, double = false } = {}) {
  const M = lit ? T.MeshLambertMaterial : T.MeshBasicMaterial, m = new T.Mesh(new T.PlaneGeometry(w, h), new M({ map: texture, transparent: true, alphaTest: 0.08, side: double ? T.DoubleSide : T.FrontSide }));
  m.castShadow = cast; return m;
}
function picture3d(draw, key, w, h, res, o) { return flat(paint2d(key, Math.round(w * res), Math.round(h * res), (c, W, H) => { c.scale(res / 100, res / 100); draw(c, W * 100 / res, H * 100 / res); }), w, h, o); }

// ---- time ----
const EASE = { soft: (p) => soft(p), in: (p) => p * p * p, out: ease.outCubic, back: (p) => ease.outBack(p, 1.6), bounce: ease.outBounce, linear: (p) => p, elastic: ease.outElastic, snap: (p) => (p > 0 ? 1 : 0) };
// Numbers that change at given moments: `keys` is a list of {at, dur, ease, name: value}.
function keyed(s, base, keys) {
  const out = { ...base };
  for (const k of keys || []) {
    const from = s.time(k.at) + (k.after || 0); if (s.t < from) continue;
    const p = (EASE[k.ease || "soft"] || EASE.soft)(clamp((s.t - from) / (k.dur ?? 0.6)));
    for (const [name, v] of Object.entries(k)) if (!["at", "dur", "ease", "after"].includes(name)) out[name] = typeof v === "number" ? lerp(out[name] ?? 0, v, p) : v;
  }
  return out;
}

// ---- cast ----
class Actor {
  constructor(s, spec, index, scene) {
    Object.assign(this, { s, spec, index, seed: seedOf(spec.who + index) });
    this.canvas = G.makeCanvas(8, 8); this.edge = G.makeCanvas(8, 8);
    this.texture = null; this.material = new T.MeshLambertMaterial({ transparent: true, alphaTest: 0.06 });
    const w = PUPPET.w / PUPPET.perMetre, h = PUPPET.h / PUPPET.perMetre, g = new T.PlaneGeometry(w, h); g.translate((PUPPET.left + PUPPET.w / 2) / PUPPET.perMetre, -(PUPPET.top + PUPPET.h / 2) / PUPPET.perMetre, 0);
    this.mesh = new T.Mesh(g, this.material); this.mesh.castShadow = true; this.group = new T.Group(); this.group.add(this.mesh); scene.add(this.group);
    this.style = { ...(CAST[spec.who] || {}), ...spec.style };
    if (!CAST[spec.who]) throw new Error(`nobody called ${spec.who}`);
    this.acts = (spec.do || []).map((a) => ({ ...a, from: s.time(a.at) + (a.after || 0) })).sort((a, b) => a.from - b.from);
    this.drawn = null;
  }
  // Where the puppet stands, and how far through its walk it is.
  place(t) {
    let x = this.spec.x || 0, z = this.spec.z || 0, y = this.spec.y || 0, step = 0, heading = 0;
    for (const a of this.acts) if ((a.x !== undefined || a.z !== undefined || a.y !== undefined) && t >= a.from) {
      const tx = a.x ?? x, tz = a.z ?? z, ty = a.y ?? y, dist = Math.hypot(tx - x, tz - z), dur = a.dur ?? Math.max(0.3, dist / (a.speed || 1.5)), u = clamp((t - a.from) / dur), p = a.ease ? EASE[a.ease](u) : u < 1 ? lerp(u, soft(u), 0.5) : 1;
      if (u < 1 && dist > 0.15 && !a.slide) { step = (dist * p) / 0.85 + 0.001; heading = Math.sign(tx - x) || 1; }
      x = lerp(x, tx, p); z = lerp(z, tz, p); y = lerp(y, ty, p) + (a.hop ? a.hop * 4 * u * (1 - u) : 0);
    }
    return { x, y, z, step, heading };
  }
  pose(t) {
    const s = this.s, sd = this.seed, first = this.acts.find((a) => a.act), named = (a) => { if (!ACTS[a.act]) throw new Error(`scene ${s.id}: unknown act ${a.act}`); return blend(REST, { ...ACTS[a.act], ...a.with }, 1); };
    let p = this.spec.act ? named({ act: this.spec.act, with: this.spec.with }) : { ...REST, hands: REST.hands };
    for (const a of this.acts) if (a.act && t >= a.from) p = blend(p, named(a), a === first && a.from <= s.start ? 1 : settle((t - a.from) / (a.quick ? 0.35 : 0.75)));
    p = blend(p, {}, 0);
    // Speech moves the whole body: a nod on the long words, hands that beat time.
    const loud = this.speaks ? s.mouth.level : 0, word = this.speaks ? s.word : null;
    if (word) { const len = word.word.length, u = (t - word.start) / 0.42, beat = len > 4 && u < 1 && u > 0 ? Math.sin(u * Math.PI) * Math.min(1, len / 8) : 0, side = seedOf(word.word + word.start) % 2; p.nod += 0.3 * beat; p.brow += 0.35 * beat; p.y += 5 * beat; p.tilt += (side ? 1 : -1) * 0.022 * beat; p.hands = p.hands.map((h, i) => (p.grip[i] === "fist" || p.elbow || h[1] > -200 ? h : [h[0] * (1 + 0.05 * beat), h[1] - 16 * beat * (i === side ? 1 : 0.35)])); }
    const slow = (k, f = 0.5) => U.noise1(t * f + sd, k);
    p.tilt += 0.022 * slow(1); p.lean += 0.012 * slow(2, 0.35); p.hipX += 5 * slow(3, 0.3); p.nod += 0.05 * slow(4, 0.7); p.y += 1.8 * Math.sin(t * 2.1 + sd);
    p.hands = p.hands.map((h, i) => [h[0] + 4 * slow(5 + i, 0.8), h[1] + 4 * slow(7 + i, 0.8) + 1.6 * Math.sin(t * 2.1 + sd)]);
    const wv = this.current(t, "waves"); if (wv) p.hands[1] = [p.hands[1][0] + 34 * Math.sin(t * 11), p.hands[1][1]];
    const sc = this.current(t, "scrub"); if (sc) { p.hands[1] = [p.hands[1][0] + 44 * Math.sin(t * 6), p.hands[1][1] + 10 * Math.cos(t * 6)]; }
    p.look = [p.look[0] + 0.12 * Math.round(slow(9, 0.6) * 2) / 2, p.look[1]];
    const n = Math.floor(t / 2.7 + U.hash(sd)), when = (n + 0.2 + 0.7 * U.hash(n, sd)) * 2.7 - U.hash(sd) * 2.7; if (p.lid < 0.9 && Math.abs(t - when) < 0.075) p.lid = 1;
    p.squash = loud * 0.012;
    return p;
  }
  current(t, name) { let v = 0; for (const a of [{ act: this.spec.act, from: -1 }, ...this.acts]) if (a.act && t >= a.from) v = ACTS[a.act][name] || 0; return v; }
  held(t) { let v = this.spec.held || []; for (const a of this.acts) if (a.held && t >= a.from) v = a.held; return (Array.isArray(v) ? v : [v]).map((h) => (typeof h === "string" ? { what: h } : h)).filter((h) => h.what !== "nothing"); }
  update(t, camera, pixels) {
    const s = this.s, spot = this.place(t), from = this.spec.at !== undefined ? s.time(this.spec.at) : -1, until = this.spec.until !== undefined ? s.time(this.spec.until) : 1e9;
    this.group.visible = t >= from && t < until; if (!this.group.visible) return;
    this.speaks = this.spec.speaks ?? this.spec.who === "host";
    this.group.position.set(spot.x, spot.y, spot.z); const size = this.spec.s || 1; this.group.scale.set(size * (this.spec.flip ? -1 : 1), size, size);
    this.group.rotation.set(0, Math.atan2(camera.position.x - spot.x, camera.position.z - spot.z), 0); if (this.spec.fixed !== undefined) this.group.rotation.y = this.spec.fixed;
    const spin = keyed(s, { rz: this.spec.rz || 0 }, this.spec.keys); this.mesh.rotation.z = (spin.rz * Math.PI) / 180;
    const scale = Math.min(2.6, Math.max(0.5, Math.ceil(((pixels / PUPPET.perMetre) * size) * 4) / 4)), beat = Math.floor(t * 30 + 0.01) - (this.spec.smooth || this.speaks ? 0 : Math.floor(t * 30 + 0.01) % 2), key = `${beat}|${scale}`;
    if (key === this.drawn) return; this.drawn = key;
    const W = Math.round(PUPPET.w * scale), H = Math.round(PUPPET.h * scale);
    if (this.canvas.width !== W || !this.texture) { this.canvas.width = this.edge.width = W; this.canvas.height = this.edge.height = H; this.texture?.dispose(); this.texture = new T.CanvasTexture(this.edge); this.texture.colorSpace = T.SRGBColorSpace; this.texture.generateMipmaps = false; this.texture.minFilter = T.LinearFilter; this.material.map = this.texture; this.material.needsUpdate = true; }
    const ctx = this.canvas.getContext("2d"), p = this.pose(beat / 30);
    if (spot.step) { p.step = spot.step; if (Math.abs(p.turn) < 0.4) p.turn = 0.6 * spot.heading; const sw = Math.cos(spot.step * Math.PI * 2) * 34; p.hands = p.hands.map((h, i) => (h[1] > -200 ? [h[0] * 0.75 + (i ? -sw : sw), h[1]] : h)); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.setTransform(scale, 0, 0, scale, -PUPPET.left * scale, -PUPPET.top * scale); ctx.scale(1 + p.squash, 1 - p.squash);
    drawPuppet(ctx, this.style, p, this.speaks ? s.mouth.shape : { open: 0, wide: 0.5, round: 0, on: 0 }, t, this.held(t));
    // The white rim left by the scissors.
    const e = this.edge.getContext("2d"), r = 5.5 * scale; e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = "source-over"; e.clearRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) e.drawImage(this.canvas, Math.cos(i * 0.5236) * r, Math.sin(i * 0.5236) * r);
    e.globalCompositeOperation = "source-in"; e.fillStyle = "#FFFDF7"; e.fillRect(0, 0, W, H); e.globalCompositeOperation = "source-over"; e.drawImage(this.canvas, 0, 0);
    this.texture.needsUpdate = true;
  }
  // The top of the head, for speech bubbles and labels.
  head() { return new T.Vector3(0, 1.72 * (this.spec.s || 1), 0).add(this.group.position); }
}

// ---- cameras ----
// In Shorts a shot's `tall` fields replace the wide ones, and `tw` is how much narrower it is (0.62 unless given).
// shots: [{at, look: [x, y, z], w: metres across the picture there, yaw, pitch, roll, fov, to: {the same, reached by the end}, blend: seconds to move from the shot before}]
function cameraAt(s, d) {
  const shots = (d.cam || [{}]).map((c) => (s.tall && c.tall ? { ...c, ...c.tall } : c)), starts = shots.map((c, i) => (i ? s.time(c.at) + (c.after || 0) : s.start)), full = (c) => ({ look: [0, 1, 0], w: 5, yaw: 0, pitch: 8, roll: 0, fov: 30, blur: 0, ...c });
  const view = (i, t) => { const c = full(shots[i]), end = Math.min(starts[i + 1] ?? s.end, s.end), to = c.to ? { ...c, ...c.to } : { ...c, w: c.w * 0.955 }, p = (EASE[c.ease || "linear"])(clamp((t - starts[i]) / Math.max(0.1, Math.min(c.dur || 1e9, end - starts[i])))); return Object.fromEntries(["look", "w", "yaw", "pitch", "roll", "fov", "blur"].map((k) => [k, mix(c[k], to[k], p)])); };
  let i = 0; while (i + 1 < shots.length && s.t >= starts[i + 1]) i++;
  let v = view(i, s.t);
  if (i && shots[i].blend) { const p = soft((s.t - starts[i]) / shots[i].blend); if (p < 1) { const before = view(i - 1, s.t); v = Object.fromEntries(Object.keys(v).map((k) => [k, mix(before[k], v[k], p)])); } }
  if (s.tall) v.w *= shots[i].tw ?? 0.62;
  let shake = 0; for (const k of d.shake || []) { const u = s.t - s.time(k.at) - (k.after || 0); if (u >= 0) shake += (k.amp || 1) * Math.exp(-u * (k.decay || 5)); }
  for (const k of d.punch || []) { const u = s.t - s.time(k.at) - (k.after || 0); if (u >= 0 && u < (k.dur || 1e9)) v.w *= 1 - (k.by || 0.25) * ease.outCubic(clamp(u / 0.16)); }
  return { ...v, shake };
}
function aim(camera, v, t) {
  const rad = Math.PI / 180, aspect = G.W / G.H, half = Math.tan((v.fov * rad) / 2), dist = v.w / 2 / (half * aspect), hand = 0.0022 * v.w;
  const y = v.yaw * rad, p = v.pitch * rad, look = new T.Vector3(v.look[0] + hand * U.noise1(t * 0.55, 21), v.look[1] + hand * U.noise1(t * 0.5, 22), v.look[2]);
  if (G.H > G.W) look.y -= 0.06 * v.w / aspect; // Shorts: sit the subject a little high, clear of the captions.
  camera.fov = v.fov; camera.aspect = aspect; camera.near = Math.max(0.03, dist * 0.04); camera.far = dist + 90;
  camera.position.set(look.x + Math.sin(y) * Math.cos(p) * dist, look.y + Math.sin(p) * dist, look.z + Math.cos(y) * Math.cos(p) * dist);
  if (v.shake > 0.002) { const k = v.shake * v.w * 0.02; look.x += k * U.noise1(t * 26, 31); look.y += k * U.noise1(t * 26, 32); }
  camera.up.set(0, 1, 0); if (v.pitch > 80) camera.up.set(-Math.sin(y), 0, -Math.cos(y)); camera.lookAt(look); camera.rotateZ(v.roll * rad + (v.shake > 0.002 ? v.shake * 0.012 * U.noise1(t * 24, 33) : 0));
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  return dist;
}

// ---- a scene on the stage ----
class Theatre {
  constructor(s, d, assets) {
    Object.assign(this, { s, d }); const scene = (this.scene = new T.Scene()); this.camera = new T.PerspectiveCamera(30, G.W / G.H, 0.1, 100);
    const set = SETS[d.set]; if (!set) throw new Error(`scene ${s.id}: no set called ${d.set}`);
    const mood = { ...set.light, ...d.light }; this.mood = mood;
    const key = (this.key = new T.DirectionalLight(mood.key || "#FFF1DC", mood.power ?? 2.5)); key.position.set(...(mood.from || [-4, 8, 7])); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0012; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
    const reach = mood.reach || 7; Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 40 }); scene.add(key, key.target, new T.HemisphereLight(mood.sky || "#EAF4FF", mood.ground || "#A89880", mood.fill ?? 1.75));
    this.parts = []; this.named = {};
    const add = (update) => update && this.parts.push(update);
    add(set.build(scene, s, d));
    (d.props || []).map((spec) => (s.tall && spec.tall ? { ...spec, ...spec.tall } : spec)).forEach((spec, i) => {
      if (!MODELS[spec.name]) throw new Error(`scene ${s.id}: no model called ${spec.name}`);
      const group = new T.Group(); scene.add(group); const update = MODELS[spec.name](group, spec, s), from = spec.at !== undefined ? s.time(spec.at) + (spec.after || 0) : -1, until = spec.until !== undefined ? s.time(spec.until) : 1e9;
      if (spec.id) this.named[spec.id] = group;
      add((t) => {
        const v = keyed(s, spec, spec.keys); group.visible = t >= from && t < until; if (!group.visible) return;
        const grow = spec.at !== undefined && spec.pop !== false ? Math.max(0.001, ease.outBack(clamp((t - from) / 0.35), 1.9)) : 1, k = (v.s ?? 1) * grow;
        group.position.set(v.x || 0, (v.y || 0) + (v.bob ? v.bob * Math.sin(t * 2 + i) : 0), v.z || 0); group.rotation.set(((v.rx || 0) * Math.PI) / 180, ((v.ry || 0) * Math.PI) / 180, ((v.rz || 0) * Math.PI) / 180); group.scale.setScalar(k);
        update?.(t, v, from);
      });
    });
    this.cast = (d.cast || []).map((c, i) => new Actor(s, c, i, scene));
    scene.traverse((o) => { if (o.isMesh && !o.receiveShadow && o.material.side !== T.BackSide && o.material.isMeshLambertMaterial && !o.material.transparent) o.receiveShadow = true; });
  }
  draw(ctx) {
    const { s, d, scene, camera } = this, t = s.t, r = Stage.renderer, v = cameraAt(s, d), dist = aim(camera, v, t);
    this.key.target.position.set(...v.look); this.key.position.set(...(this.mood.from || [-4, 8, 7])).add(this.key.target.position);
    for (const part of this.parts) part(t, camera);
    for (const a of this.cast) { const away = camera.position.distanceTo(a.group.position.clone().setY(camera.position.y * 0.5 + 0.6)); a.update(t, camera, ((G.W / v.w) * dist) / Math.max(0.3, away)); }
    scene.updateMatrixWorld();
    // Anything drawn on top can pin itself to a place on the stage.
    s.project = (p) => { const q = new T.Vector3(...p).project(camera); return [((q.x + 1) / 2) * G.W, ((1 - q.y) / 2) * G.H]; };
    const show = (near, far, k) => { camera.near = near; camera.far = far; camera.updateProjectionMatrix(); r.setPixelRatio(k); r.clear(); r.render(scene, camera); };
    r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
    const { near, far } = camera;
    if (v.blur > 0.05) { // Soft focus behind the subject: the back is drawn small and stretched, then the front sharp over it.
      const cut = dist + (v.behind ?? 0.9), k = 1 / (1 + 3 * v.blur);
      show(cut, far, k); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; const w = Math.floor(G.W * k), h = Math.floor(G.H * k), soft1 = G.scratch("soft", w, h), sc = soft1.getContext("2d"); sc.clearRect(0, 0, w, h); sc.filter = `blur(${(2.2 * v.blur).toFixed(1)}px)`; sc.drawImage(r.domElement, 0, 0, w, h); sc.filter = "none"; ctx.drawImage(soft1, 0, 0, G.W, G.H);
      show(near, cut * 1.002, 1); ctx.drawImage(r.domElement, 0, 0, G.W, G.H);
    } else { show(near, far, 1); ctx.drawImage(r.domElement, 0, 0, G.W, G.H); }
  }
// Everything a scene put in graphics memory goes, its shadow map included, or a long video runs out. A shared texture is sent up again when next used.
  dispose() {
    this.scene.traverse((o) => { o.geometry?.dispose(); for (const m of o.material ? [].concat(o.material) : []) { m.map?.dispose(); m.dispose(); } });
    for (const a of this.cast) a.texture?.dispose();
    this.key.dispose(); Stage.renderer.renderLists.dispose();
  }
}

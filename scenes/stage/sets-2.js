// More places for the 3D stage: deep space, the sky over Mars, the navigators' room, a wedding tent and the inside of a car. The same shape as sets.js.
const starrySky = (scene, z = -34) => { const m = new T.Mesh(new T.PlaneGeometry(130, 76), new T.MeshBasicMaterial({ map: paint2d("stars-deep", 2048, 1200, (c) => { const g = c.createLinearGradient(0, 0, 2048, 1200); g.addColorStop(0, "#0B1030"); g.addColorStop(0.55, "#161C44"); g.addColorStop(1, "#2A1B3C"); c.fillStyle = g; c.fillRect(0, 0, 2048, 1200); for (let i = 0; i < 620; i++) { c.fillStyle = `rgba(255,${245 - 40 * U.hash(i, 6)},${225 - 40 * U.hash(i, 7)},${0.3 + 0.7 * U.hash(i, 3)})`; c.beginPath(); c.arc(U.hash(i, 1) * 2048, U.hash(i, 2) * 1200, 0.8 + 2.6 * U.hash(i, 4) ** 3, 0, 7); c.fill(); } }) })); m.position.z = z; scene.add(m); };
const marsPaint = () => paint2d("mars", 2048, 1024, (c) => {
  c.fillStyle = "#CB7A48"; c.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 420; i++) { const x = U.hash(i, 1) * 2048, y = U.hash(i, 2) * 1024, r = 20 + 90 * U.hash(i, 3); blob(c, x, y, r * 1.8, r * 0.5, U.hash(i, 4) > 0.5 ? "rgba(232,164,104,0.16)" : "rgba(140,66,40,0.13)", 0, 0.3 * (U.hash(i, 5) - 0.5)); }
  for (const [x, y, s] of [[380, 520, 1.2], [1030, 610, 1.5], [1620, 470, 1.1], [720, 380, 0.7], [1900, 640, 0.9]]) for (let i = 0; i < 16; i++) blob(c, x + 230 * s * (U.hash(i, x) - 0.5), y + 90 * s * (U.hash(i, y) - 0.5), 70 * s * (0.4 + U.hash(i, 3)), 26 * s * (0.4 + U.hash(i, 8)), "rgba(104,52,40,0.3)", 0);
  curve(c, [[820, 540], [900, 556], [990, 540], [1090, 566], [1180, 552]], "rgba(110,46,30,0.75)", 13);
  for (let i = 0; i < 90; i++) { const x = U.hash(i, 11) * 2048, y = 110 + U.hash(i, 12) * 800, r = 5 + 20 * U.hash(i, 13) ** 2; blob(c, x, y, r, r * 0.8, "rgba(150,76,46,0.6)", 3); blob(c, x + r * 0.2, y + r * 0.2, r * 0.7, r * 0.55, "rgba(220,146,92,0.6)", 0); }
  c.fillStyle = "#F6F1E8"; for (const [y0, k] of [[0, 1], [1024, -1]]) { c.beginPath(); c.moveTo(0, y0); for (let x = 0; x <= 2048; x += 32) c.lineTo(x, y0 + k * (46 + 22 * U.noise1(x / 150, 4 + k))); c.lineTo(2048, y0); c.fill(); }
});
const earthPaint = (s) => paint2d("earth-small", 1024, 512, (c) => { c.fillStyle = "#3C84B4"; c.fillRect(0, 0, 1024, 512); const p = d3.geoEquirectangular().fitSize([1024, 512], { type: "Sphere" }), land = topojson.feature(s.show.atlas.world, s.show.atlas.world.objects.countries); c.beginPath(); d3.geoPath(p, c)(land); c.fillStyle = "#86A863"; c.fill(); c.lineWidth = 4; c.strokeStyle = "#F7F2DF"; c.stroke(); c.beginPath(); d3.geoPath(p, c)(land); c.fill(); c.fillStyle = "#F5F4EC"; c.fillRect(0, 0, 1024, 24); c.fillRect(0, 476, 1024, 36); for (let i = 0; i < 40; i++) for (let q = 0; q < 5; q++) blob(c, U.hash(i, 1) * 1024 + q * 13, 60 + U.hash(i, 2) * 390 + 7 * U.noise1(q, i), 14, 6, "rgba(255,255,255,0.72)", 0); });
// Heights over Mars, drawn far bigger than life: MARS.up(km) is how many metres above the ground that is on the stage.
const MARS = { r: 14, up: (km) => km * 0.016 };

Object.assign(SETS, {
  // Between the planets. Nothing but stars; bring your own planets with the `globe` prop.
  deep: { light: { key: "#FFF3D8", sky: "#7C8CC8", ground: "#2A2C50", fill: 1.45, power: 3.2, from: [-7, 3, 6], reach: 9 }, build(scene) { starrySky(scene); } },
  // Low over Mars. y is the height above the ground: 80 km is at 1.28. The air glows up to about there.
  mars: {
    light: { key: "#FFF0D8", sky: "#8C86B8", ground: "#8A4A34", fill: 1.35, power: 3.1, from: [-6, 6, 6], reach: 8 },
    build(scene, s, d) {
      starrySky(scene); const ball = new T.Mesh(new T.SphereGeometry(MARS.r, 120, 80), new T.MeshLambertMaterial({ map: marsPaint() })); ball.position.set(0, -MARS.r, 0); ball.rotation.set(0.9, 0.4, 0); ball.receiveShadow = true; scene.add(ball);
      for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.SphereGeometry(MARS.r + MARS.up(18 + i * 16), 100, 64), new T.MeshBasicMaterial({ color: ["#FFB27A", "#FFA878", "#F59A86", "#D98CA0", "#A684B8"][i], transparent: true, opacity: 0.16 - i * 0.017, side: T.BackSide, depthWrite: false })); m.position.copy(ball.position); scene.add(m); }
      return (t) => { ball.rotation.y = 0.4 + (t - s.start) * ((d.turn ?? 1.6) * Math.PI) / 180; };
    },
  },
  // Where the navigators work. `night: true` darkens the windows. `board` writes a heading on the wall chart.
  nav: {
    light: { key: "#FFF1DA", sky: "#EAF1F6", ground: "#A58E76", fill: 1.75, power: 2.2, from: [-4, 8, 7] },
    build(scene, s, d) {
      ground(scene, paint2d("floor-nav", 512, 512, (c) => { c.fillStyle = "#8796A0"; c.fillRect(0, 0, 512, 512); speckle(c, 512, 512, (h) => (h > 0.5 ? "rgba(255,255,255,0.13)" : "rgba(30,40,60,0.14)"), 1600, 4); }), 40, 9);
      wall(scene, 26, 7, 0, 3.5, -3.2, paint2d(`wall-nav-${!!d.night}`, 2600, 700, (c) => {
        c.fillStyle = "#D8CDB4"; c.fillRect(0, 0, 2600, 700); c.fillStyle = "#B7A98C"; c.fillRect(0, 610, 2600, 90); stroke2(c, [[0, 610], [2600, 610]], INK, 5);
        for (const x of [330, 1960]) { panel(c, x, 180, 420, 270, "#F4EFE2", 8); c.fillStyle = d.night ? "#1D2750" : "#9CCBE0"; c.fillRect(x + 18, 198, 384, 234); for (let y = 206; y < 430; y += 22) { c.fillStyle = "rgba(250,246,232,0.8)"; c.fillRect(x + 18, y, 384, 9); } }
        for (let x = 0; x < 2600; x += 520) stroke2(c, [[x, 0], [x, 610]], "rgba(120,100,70,0.25)", 4);
      }));
      const chart = wall(scene, 4.6, 2.1, d.board_x ?? 0, 2.55, -3.13, paint2d(`chart-nav-${d.board || ""}${d.chart || ""}`, 1100, 502, (c) => { // The long curve from one planet to another.
        panel(c, 5, 5, 1090, 492, "#23365C", 9, 8); c.strokeStyle = "rgba(255,255,255,0.1)"; c.lineWidth = 2; for (let x = 50; x < 1090; x += 50) { c.beginPath(); c.moveTo(x, 12); c.lineTo(x, 490); c.stroke(); } for (let y = 50; y < 490; y += 50) { c.beginPath(); c.moveTo(12, y); c.lineTo(1088, y); c.stroke(); }
        if (d.chart === "island") { shapePath(c, [[640, 190], [720, 120], [850, 110], [960, 170], [990, 280], [920, 380], [780, 400], [670, 340]]); inked(c, "#7FA864", 7); c.setLineDash([16, 14]); curve(c, [[655, 250], [480, 235], [300, 180], [150, 215]], "#FFFDF4", 7); c.setLineDash([]); blob(c, 150, 215, 16, 16, "#E8672C", 5); c.fillStyle = "#FFFDF4"; c.font = "34px Bungee"; c.fillText(d.board || "TODAY", 36, 466); return; }
        blob(c, 510, 262, 34, 34, "#F6C042", 5); c.setLineDash([12, 12]); c.lineWidth = 4; for (const [r, k] of [[120, "#8FC1E0"], [205, "#E58A5E"]]) { c.beginPath(); c.ellipse(510, 262, r * 1.75, r, 0, 0, 7); c.strokeStyle = k; c.stroke(); } c.setLineDash([]);
        curve(c, [[300, 262], [330, 110], [560, 40], [800, 120], [868, 262]], "#FFFDF4", 7); blob(c, 300, 262, 20, 20, "#4C9AD0", 5); blob(c, 868, 262, 17, 17, "#CB6A3C", 5); c.fillStyle = "#FFFDF4"; c.font = "34px Bungee"; c.fillText(d.board || "TO MARS", 36, 466);
      })); chart.receiveShadow = true;
      for (const [x, seed] of [[-4.9, 3], [4.9, 5]]) { const cab = at(box(1.0, 1.5, 0.6, "#8D9B8C"), x, 0.75, -2.7, scene); for (let i = 0; i < 4; i++) { at(box(0.88, 0.3, 0.04, "#A2B0A0"), 0, -0.55 + i * 0.36, 0.31, cab); at(box(0.2, 0.04, 0.05, "#5E6A5C", { line: 0 }), 0, -0.5 + i * 0.36, 0.34, cab); } for (let i = 0; i < 5; i++) at(box(0.55 + 0.2 * U.hash(i, seed), 0.05, 0.4, ["#FBF8F0", "#E8C27A", "#C9D9E0"][i % 3], { line: 0.006 }), 0, 0.78 + i * 0.055, 0, cab); }
    },
  },
  // Somebody's wedding. `lights: false` turns the bulbs off.
  tent: {
    light: { key: "#FFEBC8", sky: "#FFF6E6", ground: "#B79A74", fill: 1.75, power: 2.2, from: [-3, 8, 7], reach: 8 },
    build(scene, s, d) {
      ground(scene, paint2d("floor-tent", 1024, 1024, (c) => { c.fillStyle = "#C39A6A"; c.fillRect(0, 0, 1024, 1024); for (let r = 0; r < 10; r++) for (let q = 0; q < 4; q++) { c.fillStyle = `rgba(${U.hash(r, q) > 0.5 ? "255,228,180" : "90,50,20"},${0.06 + 0.1 * U.hash(r, q, 2)})`; c.fillRect(q * 256 + (r % 2) * 128, r * 102, 254, 100); stroke2(c, [[q * 256 + (r % 2) * 128, r * 102], [q * 256 + (r % 2) * 128, r * 102 + 102]], "rgba(80,45,20,0.45)", 4); } for (let r = 0; r < 11; r++) stroke2(c, [[0, r * 102], [1024, r * 102]], "rgba(80,45,20,0.45)", 4); }), 40, 7);
      wall(scene, 30, 4.4, 0, 2.2, -4.4, paint2d("wall-tent", 3000, 440, (c) => { for (let x = 0; x < 3000; x += 60) { const g = c.createLinearGradient(x, 0, x + 60, 0); g.addColorStop(0, "#E6D8BE"); g.addColorStop(0.45, "#FFFAEE"); g.addColorStop(1, "#E9DCC4"); c.fillStyle = g; c.fillRect(x, 0, 61, 440); } for (const x of [560, 2100]) { panel(c, x, 90, 340, 240, "#BFE0D8", 7, 120); c.fillStyle = "#93B27A"; c.save(); c.clip(); c.fillRect(x, 230, 340, 120); c.restore(); stroke2(c, [[x + 170, 90], [x + 170, 330]], "#FFFAEE", 8); } }));
      for (let i = 0; i < 12; i++) { const g = new T.PlaneGeometry(2.6, 9), m = new T.Mesh(g, new T.MeshLambertMaterial({ color: i % 2 ? "#FFF8EA" : "#F0C9B4", side: T.DoubleSide })); m.position.set(-14.3 + i * 2.6, 5.5, -1.0); m.rotation.x = Math.PI / 2 - 0.42; scene.add(m); }
      for (const x of [-5.4, 5.4]) at(drum(0.08, 5.4, "#D9B88A"), x, 2.7, -3.6, scene);
      const bulbs = []; for (const [z, y, n, seed] of [[-3.2, 4.05, 22, 1], [-1.4, 4.5, 20, 2]]) for (let i = 0; i < n; i++) { const u = i / (n - 1), q = (u * 3) % 1, b = new T.Mesh(new T.SphereGeometry(0.065, 12, 10), new T.MeshBasicMaterial({ color: "#FFE9A0" })); b.position.set(-7.5 + 15 * u, y - 0.42 * 4 * q * (1 - q), z); b.userData.k = i + seed * 40; if (d.lights !== false) { scene.add(b); bulbs.push(b); } }
      return (t) => bulbs.forEach((b) => b.material.color.set(U.noise1(t * 1.2, b.userData.k) > 0.42 ? "#FFFBE0" : "#FFDF86"));
    },
  },
  // Looking back at three people through the windscreen of a car. Driver at x -0.95, middle 0, passenger 0.95, all at z 0, y -0.42 and `sit`. The world runs away behind them.
  // `speed` metres a second. `sea_at`: when the sea turns up. `sea`: "left" or "right" of the picture.
  carseat: {
    light: { key: "#FFF0CF", sky: "#DDF2FF", ground: "#B0764A", fill: 1.85, power: 2.2, from: [-3, 6, 8] },
    build(scene, s, d) {
      const out = new T.Group(); out.position.y = -0.7; scene.add(out); skyDome(out, "#4DA9D0", "#F6E9C6"); hills(out, -25, 3.6, "#B77A6A", 5);
      const land = wall(out, 90, 60, 0, 0, -30, paint2d("dirt-behind", 512, 512, (c) => { c.fillStyle = "#CB7F48"; c.fillRect(0, 0, 512, 512); speckle(c, 512, 512, (h) => (h > 0.6 ? "rgba(255,215,160,0.28)" : "rgba(110,45,15,0.2)"), 700, 9); }).clone()); land.rotation.x = -Math.PI / 2; const lm = land.material.map; lm.wrapS = lm.wrapT = T.RepeatWrapping; lm.repeat.set(18, 12); lm.needsUpdate = true;
      const tar = wall(out, 4.4, 60, 0, 0.02, -30, paint2d("tar-behind", 256, 512, (c) => { c.fillStyle = "#5C5A5C"; c.fillRect(0, 0, 256, 512); c.fillStyle = "#F4EFE0"; c.fillRect(8, 0, 7, 512); c.fillRect(241, 0, 7, 512); c.fillRect(124, 60, 9, 260); }).clone()); tar.rotation.x = -Math.PI / 2; const tm = tar.material.map; tm.wrapS = tm.wrapT = T.RepeatWrapping; tm.repeat.set(1, 10); tm.needsUpdate = true;
      const trees = Array.from({ length: 16 }, (_, i) => { const g = new T.Group(); out.add(g); gumTree(g, 0, 0, 0.8 + 0.5 * U.hash(i, 2), (i % 2) + 1); g.userData.side = i % 2 ? 1 : -1; g.position.x = g.userData.side * (4.2 + 4 * U.hash(i, 3)); return g; });
      const dir = d.sea === "right" ? 1 : -1, sea = new T.Group(); out.add(sea); const water = wall(sea, 60, 60, dir * 34, 0.05, -30, paint2d("sea", 1024, 1024, (c) => { c.fillStyle = "#2F8FB8"; c.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 260; i++) { const x = U.hash(i, 1) * 1024, y = U.hash(i, 2) * 1024; curve(c, [[x, y], [x + 20, y - 7], [x + 42, y], [x + 64, y - 6]], "rgba(255,255,255,0.6)", 4); } })); water.rotation.x = -Math.PI / 2; const far = wall(sea, 64, 7, dir * 21, 1.6, -24, paint2d("sea-far", 2048, 224, (c) => { const g = c.createLinearGradient(0, 50, 0, 224), land = [[1440, 230], [1472, 124], [1498, 98], [1524, 48], [1548, 32], [1586, 24], [1622, 34], [1660, 62], [1712, 76], [1766, 112], [1840, 130], [1930, 126], [2056, 138], [2056, 230]]; g.addColorStop(0, "#2A7FA8"); g.addColorStop(1, "#3FA3C8"); c.fillStyle = g; c.fillRect(0, 50, 1560, 174); for (let i = 0; i < 90; i++) { const x = U.hash(i, 4) * 1440, y = 60 + U.hash(i, 5) * 156; curve(c, [[x, y], [x + 7, y - 4], [x + 15, y]], "rgba(255,255,255,0.75)", 2.4); } c.beginPath(); land.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fillStyle = "#B77A6A"; c.fill(); c.lineWidth = 5; c.strokeStyle = "#FFFDF7"; c.stroke(); })); // Open water, with a headland where the coast begins.
      far.material.transparent = true; far.receiveShadow = false; if (dir > 0) far.scale.x = -1, far.material.side = T.DoubleSide; const sand = wall(sea, 1.4, 60, dir * 3.6, 0.06, -30, paint2d("sand", 64, 64, (c) => { c.fillStyle = "#F0DDAE"; c.fillRect(0, 0, 64, 64); })); sand.rotation.x = -Math.PI / 2;
      // The car round them: bench seat, pillars, roof and dashboard.
      const paint = d.color || "#E8C27A"; at(box(3.5, 0.95, 0.28, "#A5503C"), 0, 0.42, -0.5, scene); for (const x of [-1.05, 0, 1.05]) at(box(0.62, 0.3, 0.2, "#B9634C"), x, 1.05, -0.52, scene); at(box(3.9, 0.34, 0.5, "#A5503C"), 0, -0.1, -0.15, scene);
      for (const x of [-1.95, 1.95]) { const p = at(box(0.2, 2.1, 0.2, paint), x, 0.9, 0.35, scene); p.rotation.z = x > 0 ? 0.13 : -0.13; at(box(0.12, 1.5, 0.12, paint), x * 0.93, 1.0, -0.9, scene); at(box(0.16, 0.75, 1.6, paint), x * 1.03, 0.1, -0.2, scene); }
      at(box(3.9, 0.2, 1.7, paint), 0, 1.92, -0.35, scene); at(box(4.3, 0.42, 0.5, "#6E4A38"), 0, -0.08, 0.95, scene); at(box(4.5, 0.3, 0.3, paint), 0, -0.28, 1.3, scene); at(box(4.7, 5, 0.3, paint), 0, -2.95, 1.36, scene);
      const mirror = at(box(0.6, 0.2, 0.07, "#3A3A40"), 0, 1.66, 0.62, scene); at(box(0.5, 0.13, 0.02, "#BFDCE8", { line: 0 }), 0, 0, -0.045, mirror);
      const steer = new T.Group(); steer.position.set(-0.95, 0.42, 0.62); steer.rotation.x = -0.35; scene.add(steer); at(solid(new T.TorusGeometry(0.33, 0.035, 12, 36), "#33323A"), 0, 0, 0, steer); at(box(0.6, 0.07, 0.04, "#33323A", { line: 0.006 }), 0, 0, 0, steer); at(drum(0.08, 0.05, "#E9E4D6", { line: 0.006 }), 0, 0, 0.02, steer).rotation.x = Math.PI / 2;
      return (t) => { const m = (d.speed ?? 12) * (t - s.start); lm.offset.y = (-m / 5) % 1; tm.offset.y = (-m / 6) % 1; steer.rotation.z = 0.05 * U.noise1(t * 1.4, 3); const wet = d.sea_at !== undefined && t >= s.time(d.sea_at); sea.visible = wet; trees.forEach((g, i) => { g.position.z = -4 - ((U.hash(i, 7) * 40 + m) % 40); g.visible = !(wet && g.userData.side === dir); }); };
    },
  },
});

// More drawings for the `card` model, on a sheet 600 wide.
Object.assign(CARDS, {
  // Height over Mars, worked out again and again. points: [{km, at, label}], top: km at the top, line: a height to mark, with line_text, guess_at: carry the slope on, with a question mark.
  trend(c, v, w, h, s) {
    const x0 = 78, x1 = w - 34, y0 = 34, y1 = h - 46, top = v.top || 250, Y = (km) => lerp(y1, y0, km / top), n = v.points.length + (v.guess_at !== undefined ? 1 : 0), X = (i) => lerp(x0 + 40, x1 - 100, n > 1 ? i / (n - 1) : 0.5);
    panel(c, 3, 3, w - 6, h - 6, "#23365C", 7, 10); for (let km = 0; km <= top; km += 50) { stroke2(c, [[x0, Y(km)], [x1, Y(km)]], "rgba(255,255,255,0.16)", 2); say(c, String(km), x0 - 10, Y(km), { size: 21, width: 70, align: "right", valign: "middle", fam: TYPE, color: "#C9D6EC", boil: 0 }); }
    if (v.line) { c.fillStyle = "rgba(227,64,42,0.34)"; c.fillRect(x0, Y(v.line), x1 - x0, y1 - Y(v.line)); c.setLineDash([14, 10]); stroke2(c, [[x0, Y(v.line)], [x1, Y(v.line)]], "#FF7A5C", 5); c.setLineDash([]); say(c, v.line_text || `${v.line} km`, x0 + 10, Y(v.line) + 9, { size: 20, width: 420, height: 30, fam: BIG, color: "#FFD9CC", boil: 0 }); }
    const on = v.points.filter((p) => s.t >= s.time(p.at)); on.forEach((p, i) => { const u = clamp((s.t - s.time(p.at)) / 0.35), a = i ? [X(i - 1), Y(on[i - 1].km)] : null, b = [X(i), Y(p.km)]; if (a) stroke2(c, [a, [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]], "#FFE14A", 8); });
    if (v.guess_at !== undefined && s.t >= s.time(v.guess_at)) { const u = clamp((s.t - s.time(v.guess_at)) / 0.5), i = v.points.length, a = [X(i - 1), Y(v.points[i - 1].km)], b = [X(i), Y(v.guess ?? 50)]; c.setLineDash([16, 12]); stroke2(c, [a, [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]], "#FFE14A", 7); c.setLineDash([]); if (u >= 1) say(c, "?", b[0], b[1], { size: 78, width: 90, align: "center", valign: "middle", fam: BIG, color: "#fff", stroke: "#23262E", strokeW: 14, boil: 0 }); }
    on.forEach((p, i) => { const u = ease.outBack(clamp((s.t - s.time(p.at)) / 0.3), 1.8), x = X(i), y = Y(p.km); if (u <= 0) return; if (p.low) stroke2(c, [[x, Y(p.low)], [x, y]], "#FFFDF4", 13); blob(c, x, y, 13 * u, 13 * u, "#FFE14A", 5); say(c, p.label || String(p.km), x + 22, y - 28, { size: 38 * u + 1, min: 1, width: 300, align: "left", valign: "middle", fam: BIG, color: "#fff", stroke: "#23262E", strokeW: 10, boil: 0 }); });
  },
  // The drive to the wedding: two roads leaving one house, a small angle apart. go: how far along the wrong one the car is, 0 to 1. reveal: 1 shows where they should be.
  route(c, v, w, h) {
    panel(c, 3, 3, w - 6, h - 6, "#F1E7CC", 7, 8); c.save(); c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 6); c.clip();
    shapePath(c, [[-40, -40], [190, -40], [150, 40], [96, 96], [70, 170], [-40, 210]]); c.fillStyle = "#9CCBE0"; c.fill(); c.lineWidth = 5; c.strokeStyle = "#5C93AE"; c.stroke();
    for (let i = 0; i < 26; i++) { const x = 150 + 420 * U.hash(i, 1), y = 30 + (h - 60) * U.hash(i, 2); curve(c, [[x, y], [x + 7, y - 9], [x + 14, y]], "rgba(110,130,80,0.55)", 3); }
    c.setLineDash([18, 12]); stroke2(c, [[w - 330, 0], [w - 300, h * 0.4], [w - 345, h]].map(([x, y]) => [x, y]), "#B0764A", 5); c.setLineDash([]);
    const a = [w - 70, h - 60], good = [w - 105, 62], bad = [118, 84], q = [w - 190, h * 0.52], P = (p) => [(1 - p) ** 2 * a[0] + 2 * p * (1 - p) * q[0] + p * p * bad[0], (1 - p) ** 2 * a[1] + 2 * p * (1 - p) * q[1] + p * p * bad[1]], go = clamp(v.go || 0);
    stroke2(c, [a, good], "#C9B48A", 17); stroke2(c, [a, good], "#FFFDF4", 10); const road = Array.from({ length: 30 }, (_, i) => P(i / 29)); stroke2(c, road, "#C9B48A", 17); stroke2(c, road, "#FFFDF4", 10);
    if (go > 0.01) stroke2(c, Array.from({ length: 30 }, (_, i) => P((i / 29) * go)), "#E3170A", 9);
    blob(c, a[0], a[1], 15, 15, "#4C88C4", 5); say(c, "home", a[0], a[1] + 30, { size: 26, width: 120, align: "center", valign: "middle", fam: NOTE, color: INK, boil: 0 });
    if ((v.reveal ?? 1) > 0.5) { blob(c, good[0], good[1], 16, 16, "#4E9A57", 5); say(c, "the wedding", good[0] - 24, good[1] - 30, { size: 32, width: 220, align: "center", valign: "middle", fam: NOTE, color: "#2E6A38", boil: 0 }); }
    const [cx, cy] = P(go); blob(c, cx, cy, 19, 19, "#E3170A", 6); say(c, v.text || "us", cx + (go > 0.7 ? 48 : -40), cy + (go > 0.7 ? 30 : -14), { size: 40, width: 160, align: "center", valign: "middle", fam: NOTE, color: "#A81408", boil: 0 }); c.restore();
  },
  // An email. subject, body, from, to. `blank`: grey bars for the words, when nobody knows what the real one said.
  email(c, v, w, h) { panel(c, 3, 3, w - 6, h - 6, "#FBFAF5", 7, 10); c.fillStyle = "#5C7FA8"; c.fillRect(7, 7, w - 14, 50); for (const [i, k] of ["#F2B84B", "#A9CDB4", "#E8718D"].entries()) blob(c, w - 34 - i * 34, 32, 10, 10, k, 3); say(c, "EMAIL", 24, 32, { size: 28, width: 200, valign: "middle", fam: BIG, color: "#fff", boil: 0 }); [["To", v.to || "the navigators"], ["Subject", v.subject || ""]].forEach(([a, b], i) => { if (v.blank) b = ""; say(c, a, 28, 74 + i * 48, { size: 26, width: 120, fam: TYPE, color: C.muted, boil: 0 }); say(c, b, 150, 72 + i * 48, { size: 29, min: 16, width: w - 180, height: 38, fam: TYPE, boil: 0 }); stroke2(c, [[24, 114 + i * 48], [w - 24, 114 + i * 48]], C.line, 3); }); if (v.blank) { c.fillStyle = "#C9C5BB"; for (const [x, y, k] of [[150, 80, 0.34], [150, 128, 0.46], [28, 190, 0.86], [28, 232, 0.78], [28, 274, 0.5]]) if (y < h - 30) c.fillRect(x, y, (w - x - 28) * k, 20); return; } say(c, v.body || "", 28, 184, { size: v.size || 36, min: 18, width: w - 56, height: h - 210, fam: TYPE, leading: 1.25, boil: 0 }); },
  // A radio signal running across a screen, until it isn't. cut_at
  signal(c, v, w, h, s) { panel(c, 3, 3, w - 6, h - 6, "#12261F", 8, 12); for (let y = 40; y < h; y += 40) stroke2(c, [[14, y], [w - 14, y]], "rgba(124,240,168,0.12)", 2); for (let x = 40; x < w; x += 40) stroke2(c, [[x, 14], [x, h - 14]], "rgba(124,240,168,0.12)", 2); const cut = v.cut_at === undefined ? 1e9 : s.time(v.cut_at), pts = []; for (let x = 20; x <= w - 20; x += 5) { const when = s.t - (w - 20 - x) / 170, q = when < cut ? 1 : 0; pts.push([x, h / 2 + q * (h * 0.3) * Math.sin(when * 13) * (0.72 + 0.28 * U.noise1(when * 3, 2)) + (q ? 0 : 3 * U.noise1(when * 18, 4))]); } stroke2(c, pts, "#7CF0A8", 7); },
});
Object.assign(HELD, {
  sandwich: (c) => { c.save(); c.rotate(-0.15); shapePath(c, [[-50, 12], [0, -58], [50, 12]]); inked(c, "#F3DDAE", 6); curve(c, [[-46, 20], [-20, 14], [8, 22], [30, 14], [50, 20]], "#6FA054", 9); c.beginPath(); c.roundRect(-52, 22, 104, 15, 5); inked(c, "#E9C98C", 5); c.restore(); },
  cup: (c) => { c.beginPath(); c.moveTo(-34, -66); c.lineTo(34, -66); c.quadraticCurveTo(28, -14, 0, -8); c.quadraticCurveTo(-28, -14, -34, -66); inked(c, "#F2C24A", 5); for (const x of [-1, 1]) { c.beginPath(); c.arc(x * 38, -46, 15, 0, 7); inked(c, null, 6); } c.beginPath(); c.roundRect(-7, -10, 14, 22, 2); inked(c, "#D9A23C", 4); c.beginPath(); c.roundRect(-24, 10, 48, 13, 3); inked(c, "#5E3B22", 4); },
  letter: (c) => { c.save(); c.rotate(-0.12); c.beginPath(); c.roundRect(-46, -52, 92, 62, 4); inked(c, "#FFFDF4", 5); curve(c, [[-44, -50], [0, -16], [44, -50]], INK, 4); blob(c, 30, -4, 7, 7, "#C8321E", 0); c.restore(); },
});
Object.assign(CAST, {
  // The navigators, and a wedding. Nobody here is a real person.
  nava: { skin: "#C98A62", hair: "#2B211E", hairStyle: "short", glasses: "round", outfit: "shirt", shirt: "#8FB3C9", bottoms: "pants", shorts: "#3E4656" },
  navb: { skin: "#8D5A3B", hair: "#1E1713", hairStyle: "bun", outfit: "shirt", shirt: "#E8C27A", bottoms: "pants", shorts: "#5A4A40", build: "slim" },
  bride: { skin: "#8D5A3B", hair: "#1E1713", hairStyle: "bun", outfit: "dress", shirt: "#FFFDF8", robe: "#FFFDF8", trim: "#F3E2A9" },
  groom: { skin: "#D99A6C", hair: "#4A2E1E", hairStyle: "quiff", outfit: "suit", robe: "#33405E", trim: "#E8718D", bottoms: "pants", shorts: "#2A3550" },
  guesta: { skin: "#E8B894", hair: "#8C8C8C", hairStyle: "short", facialHair: "mustache", outfit: "suit", robe: "#7A6A54", trim: "#5B8E8A", bottoms: "pants", shorts: "#5E5140" },
  guestb: { skin: "#B97A52", hair: "#3A2A20", hairStyle: "ponytail", outfit: "dress", shirt: "#E8916A", robe: "#E8916A", trim: "#F3E2A9" },
  postie: { skin: "#C98A62", hair: "#4A2E1E", hairStyle: "short", facialHair: "mustache", outfit: "shirt", shirt: "#E8C27A", bottoms: "shorts", shorts: "#3E4656" },
});

// More places for the 3D stage: a workshop, the room where the mirror was tested, Tommy's kitchen, and a hotel bathroom. The same shape as sets.js.
Object.assign(SETS, {
  // A big hall with yellow lines on the floor, where things are built and tried out. `beam: false` leaves out the crane.
  workshop: {
    light: { key: "#FFF0D2", sky: "#DCE8E4", ground: "#8A7A54", fill: 1.5, power: 2.4, from: [-4, 9, 7], reach: 9 },
    build(scene, s, d) {
      ground(scene, paint2d("floor-workshop", 512, 512, (c) => { c.fillStyle = "#A88F5A"; c.fillRect(0, 0, 512, 512); speckle(c, 512, 512, (h) => (h > 0.5 ? "rgba(255,240,200,0.12)" : "rgba(60,40,10,0.12)"), 1300, 5); stroke2(c, [[0, 0], [512, 0]], "#F6C93A", 18); stroke2(c, [[0, 0], [0, 512]], "#F6C93A", 18); }), 44, 24);
      wall(scene, 40, 12, 0, 6, -6, paint2d("wall-workshop", 2400, 720, (c) => { c.fillStyle = "#7E9A8E"; c.fillRect(0, 0, 2400, 720); for (let x = 0; x < 2400; x += 60) stroke2(c, [[x, 0], [x, 720]], "rgba(30,50,45,0.2)", 5); c.fillStyle = "#5F7A70"; c.fillRect(0, 560, 2400, 160); for (let i = 0; i < 6; i++) { c.fillStyle = "#CFE3DC"; c.fillRect(90 + i * 400, 90, 220, 110); stroke2(c, [[200 + i * 400, 90], [200 + i * 400, 200]], "#4F6A60", 8); } }));
      for (const x of [-6.4, 6.4]) { for (const k of [-0.4, 0.4]) at(box(0.12, 7, 0.12, "#D9A23C"), x + k, 3.5, -4.6, scene); for (let i = 0; i < 6; i++) { const q = at(box(1.35, 0.08, 0.08, "#D9A23C"), x, 0.7 + i * 1.1, -4.6, scene); q.rotation.z = i % 2 ? 0.9 : -0.9; } }
      if (d.beam !== false) at(box(18, 0.4, 0.4, "#D9A23C"), 0, 6.6, -4.4, scene);
    },
  },
  // From episode 6: up in the air, off an island. The sea is far below, at y -5. island: x of a green island on the horizon, or false. rough: true puts white caps on the water. time: day or late.
  sky: {
    light: { key: "#FFF4DC", sky: "#D6EEFF", ground: "#5E93B0", fill: 1.7, power: 2.7, from: [-5, 8, 7], reach: 8 },
    build(scene, s, d) {
      skyDome(scene, "#4FA3D6", "#DDF0F2"); { const back = scene.children[scene.children.length - 1]; back.geometry = new T.CylinderGeometry(43, 43, 62, 48, 1, true); back.material.side = T.BackSide; back.position.set(0, 10, 0); } const y0 = -5, sea = ground(scene, paint2d(`sea-${!!d.rough}`, 1024, 1024, (c) => { c.fillStyle = "#2F7FA8"; c.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 900; i++) { const x = U.hash(i, 1) * 1024, y = U.hash(i, 2) * 1024, w = 10 + 30 * U.hash(i, 3); curve(c, [[x, y], [x + w / 2, y - 4], [x + w, y]], U.hash(i, 4) > 0.5 ? "rgba(255,255,255,0.16)" : "rgba(10,50,90,0.2)", 4); } if (d.rough) for (let i = 0; i < 150; i++) { const x = U.hash(i, 11) * 1024, y = U.hash(i, 12) * 1024, w = 18 + 34 * U.hash(i, 13); curve(c, [[x, y], [x + w / 2, y - 9], [x + w, y]], "rgba(255,255,255,0.92)", 8); } }), 90, 9); sea.position.y = y0; sea.receiveShadow = false;
      if (d.island !== false) { const m = flat(paint2d("island", 1024, 256, (c) => { const p = [[0, 256], [60, 214], [170, 190], [260, 120], [350, 84], [430, 44], [520, 70], [610, 58], [700, 120], [830, 176], [960, 222], [1024, 256]]; shapePath(c, p); c.lineWidth = 20; c.strokeStyle = "#FFFDF7"; c.stroke(); c.fillStyle = "#6F9A62"; c.fill(); for (const [x, y] of [[300, 170], [440, 130], [590, 140], [740, 190]]) curve(c, [[x, y - 40], [x + 20, y + 20], [x - 8, y + 80]], "rgba(40,80,50,0.35)", 12); c.fillStyle = "#EAD9A8"; c.fillRect(20, 244, 984, 12); }), 15, 3.7, { cast: false }); m.position.set(d.island ?? 6, y0 + 1.7, -24); scene.add(m); }
      const move = clouds(scene, d.clouds ?? 6, -22); return (t) => { move(t); sea.material.map.offset.y = (t - s.start) * 0.012 * (d.speed ?? 1); };
    },
  },
  // The runway by the sea.
  runway: {
    light: { key: "#FFF0CF", sky: "#DDF2FF", ground: "#A8946A", fill: 1.6, power: 2.7, from: [-5, 8, 7], reach: 9 },
    build(scene, s, d) {
      skyDome(scene, "#4DA9D0", "#E8F2E4"); const sea = wall(scene, 90, 2.4, 0, 0.9, -23, paint2d("sea-strip", 1024, 64, (c) => { c.fillStyle = "#2F86AE"; c.fillRect(0, 0, 1024, 64); for (let i = 0; i < 70; i++) { const x = U.hash(i, 1) * 1024, y = 8 + U.hash(i, 2) * 52; stroke2(c, [[x, y], [x + 26, y]], "rgba(255,255,255,0.4)", 3); } })); sea.receiveShadow = false;
      ground(scene, paint2d("dry-grass", 1024, 1024, (c) => { c.fillStyle = "#C2A766"; c.fillRect(0, 0, 1024, 1024); speckle(c, 1024, 1024, (h) => (h > 0.5 ? "rgba(255,240,190,0.25)" : "rgba(90,80,30,0.2)"), 1700, 8); }), 60, 8); hills(scene, -20, 1.6, "#6E8A55", 9);
      const tar = wall(scene, 60, 6.4, 0, 0.012, 0, (() => { const t = paint2d("runway", 1024, 512, (c) => { c.fillStyle = "#6A686B"; c.fillRect(0, 0, 1024, 512); speckle(c, 1024, 512, (h) => (h > 0.5 ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.14)"), 1500, 6); c.fillStyle = "#F4EFE0"; for (const y of [18, 484]) c.fillRect(0, y, 1024, 12); for (let x = 60; x < 1024; x += 512) c.fillRect(x, 244, 280, 22); }).clone(); t.wrapS = T.RepeatWrapping; t.repeat.set(6, 1); t.needsUpdate = true; return t; })()); tar.rotation.x = -Math.PI / 2; const move = clouds(scene, 5, -22); return (t) => { move(t); tar.material.map.offset.x = ((t - s.start) * (d.speed || 0)) / 10; };
    },
  },
  // The town hall: a stage with a curtain, a wooden floor and bunting. sign: words over the stage.
  hall: {
    light: { key: "#FFEBC8", sky: "#F2E6D4", ground: "#8E6444", fill: 1.55, power: 2.4, from: [-4, 8, 7], reach: 8 },
    build(scene, s, d) {
      ground(scene, paint2d("floor-hall", 1024, 1024, (c) => { c.fillStyle = "#B98A56"; c.fillRect(0, 0, 1024, 1024); for (let y = 0; y < 1024; y += 64) { c.fillStyle = `rgba(${(y / 64) % 2 ? "255,225,180" : "80,40,15"},0.10)`; c.fillRect(0, y, 1024, 64); stroke2(c, [[0, y], [1024, y]], "rgba(70,35,12,0.35)", 3); } }), 36, 6);
      wall(scene, 26, 8, 0, 4, -4.4, paint2d("wall-hall", 2600, 800, (c) => { c.fillStyle = "#E8D9B5"; c.fillRect(0, 0, 2600, 800); c.fillStyle = "#7F9C8C"; c.fillRect(0, 560, 2600, 240); stroke2(c, [[0, 560], [2600, 560]], "#5F7A6C", 14); for (const x of [180, 2140]) { panel(c, x, 170, 280, 320, "#BFE0EA", 9); stroke2(c, [[x + 140, 170], [x + 140, 490]], "#FFFDF4", 12); stroke2(c, [[x, 330], [x + 280, 330]], "#FFFDF4", 12); } c.fillStyle = "#5E2A20"; c.fillRect(760, 120, 1080, 560); for (let x = 760; x < 1840; x += 60) { const g = c.createLinearGradient(x, 0, x + 60, 0); g.addColorStop(0, "#8E2A1E"); g.addColorStop(0.5, "#C8452F"); g.addColorStop(1, "#8E2A1E"); c.fillStyle = g; c.fillRect(x, 120, 60, 560); } c.fillStyle = "#D9A23C"; c.fillRect(740, 96, 1120, 34); c.fillStyle = "#A5683C"; c.fillRect(740, 680, 1120, 120); }));
      if (d.sign && !s.tall) at(picture3d((c, w, h) => { panel(c, 5, 5, w - 10, h - 10, "#FBF8F0", 6, 8); c.font = `${Math.round(h * 0.5)}px Bungee`; c.fillStyle = "#C8321E"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(d.sign, w / 2, h * 0.54, w * 0.92); }, `hall-${d.sign}`, 4.6, 0.75, 220), 0, 3.05, -4.2, scene);
    },
  },
  // The dim room where the mirror was made and tested. `lamp: false` leaves out the pool of light on the wall.
  lab: {
    light: { key: "#FFE9C4", sky: "#B9D0E0", ground: "#4A5560", fill: 1.35, power: 2.5, from: [-4, 8, 6] },
    build(scene, s, d) {
      ground(scene, paint2d("floor-lab", 512, 512, (c) => { c.fillStyle = "#5E6E76"; c.fillRect(0, 0, 512, 512); speckle(c, 512, 512, (h) => (h > 0.5 ? "rgba(255,255,255,0.09)" : "rgba(10,20,30,0.14)"), 1300, 5); stroke2(c, [[0, 0], [512, 0], [512, 512]], "rgba(20,30,40,0.4)", 5); }), 40, 9);
      wall(scene, 30, 10, 0, 5, -4.2, paint2d(`wall-lab-${d.lamp !== false}`, 2400, 800, (c) => {
        c.fillStyle = "#3F5866"; c.fillRect(0, 0, 2400, 800); for (let y = 0; y < 800; y += 80) for (let x = (y / 80) % 2 ? -80 : 0; x < 2400; x += 160) { c.lineWidth = 3; c.strokeStyle = "rgba(15,30,40,0.3)"; c.strokeRect(x, y, 160, 80); }
        if (d.lamp !== false) { const g = c.createRadialGradient(1200, 480, 40, 1200, 480, 620); g.addColorStop(0, "rgba(255,226,170,0.42)"); g.addColorStop(1, "rgba(255,226,170,0)"); c.fillStyle = g; c.fillRect(0, 0, 2400, 800); }
        for (const [y, k] of [[70, "#C8452F"], [112, "#D9A23C"]]) { curve(c, [[0, y], [2400, y]], INK, 22); curve(c, [[0, y], [2400, y]], k, 12); } c.fillStyle = "#2F434F"; c.fillRect(0, 730, 2400, 70);
      }));
      for (const [x, seed] of [[-5.2, 11], [5.2, 12]]) { const cab = at(box(1.2, 1.9, 0.7, "#6B7F88"), x, 0.95, -3.4, scene); for (let i = 0; i < 9; i++) at(box(0.16, 0.1, 0.04, ["#6FD08C", "#F2B84B", "#C8E3EA", "#E4572E"][Math.floor(4 * U.hash(i, seed))], { line: 0.005 }), -0.4 + (i % 3) * 0.4, 0.6 - Math.floor(i / 3) * 0.3, 0.36, cab); }
    },
  },
  // Tommy's kitchen. `night_until`: it is dark outside until then (leave it out for all night). `day: true` is daylight.
  kitchen: {
    light: { key: "#FFE3B0", sky: "#E6EAF6", ground: "#8A6A58", fill: 1.45, power: 2.2, from: [-3, 7, 7] },
    build(scene, s, d) {
      ground(scene, paint2d("floor-kitchen", 512, 512, (c) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? "#E9DFC8" : "#C96F4A"; c.fillRect(x * 128, y * 128, 128, 128); } }), 30, 6);
      wall(scene, 20, 7, 0, 3.5, -2.4, paint2d("wall-kitchen", 2000, 700, (c) => { c.fillStyle = "#8DBFB2"; c.fillRect(0, 0, 2000, 700); c.fillStyle = "#F3EAD2"; c.fillRect(0, 400, 2000, 300); for (let x = 0; x < 2000; x += 50) stroke2(c, [[x, 400], [x, 700]], "rgba(90,70,50,0.22)", 3); for (let y = 400; y < 700; y += 50) stroke2(c, [[0, y], [2000, y]], "rgba(90,70,50,0.22)", 3); stroke2(c, [[0, 400], [2000, 400]], INK, 5); }));
      const x0 = d.window_x ?? -1.9, pane = (k, top, low) => { const m = new T.Mesh(new T.PlaneGeometry(1.7, 1.25), new T.MeshBasicMaterial({ map: paint2d(`pane-${k}`, 340, 250, (c) => { const g = c.createLinearGradient(0, 0, 0, 250); g.addColorStop(0, top); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(0, 0, 340, 250); if (k === "night") { for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,250,225,${0.4 + 0.6 * U.hash(i, 3)})`; c.beginPath(); c.arc(U.hash(i, 1) * 340, U.hash(i, 2) * 190, 1 + 1.6 * U.hash(i, 4), 0, 7); c.fill(); } blob(c, 262, 60, 25, 25, "#FFF3C4", 0); blob(c, 252, 54, 22, 22, "#141C42", 0); } }) })); m.position.set(x0, 2.35, -2.36); scene.add(m); return m; }, night = pane("night", "#0D1433", "#2B386A"), day = pane("day", "#7CC4DE", "#EAF5E6");
      for (const [x, y, w, h] of [[0, 0.68, 1.95, 0.13], [0, -0.68, 2.05, 0.15], [-0.91, 0, 0.13, 1.4], [0.91, 0, 0.13, 1.4], [0, 0, 0.07, 1.3], [0, 0, 1.75, 0.07]]) at(box(w, h, 0.09, "#FFFDF4"), x0 + x, 2.35 + y, -2.32, scene); for (const k of [-1, 1]) at(box(0.34, 1.5, 0.05, "#D9622B"), x0 + 1.0 * k, 2.36, -2.24, scene);
      at(box(6.4, 0.86, 0.75, "#D9A66A"), 0.6, 0.43, -1.95, scene); at(box(6.6, 0.09, 0.85, "#F6F0E2"), 0.6, 0.91, -1.93, scene); for (let i = 0; i < 7; i++) { at(box(0.8, 0.66, 0.03, "#E8BC82"), -2.1 + i * 0.9, 0.44, -1.56, scene); at(drum(0.03, 0.04, "#7F8D92", { line: 0.005 }), -1.8 + i * 0.9, 0.64, -1.53, scene).rotation.x = Math.PI / 2; }
      const k = new T.Group(); k.position.set(3.0, 0.96, -1.9); scene.add(k); at(drum(0.2, 0.32, "#C8321E", { top: 0.15 }), 0, 0.16, 0, k); at(solid(new T.TorusGeometry(0.14, 0.025, 8, 20, 3.2), INK), 0, 0.33, 0, k); for (let i = 0; i < 3; i++) at(drum(0.1 - i * 0.012, 0.24 - i * 0.04, ["#4C88C4", "#F2C24A", "#E8718D"][i]), 1.0 + i * 0.28, 1.06, -2.0, scene);
      return () => { const light = d.day || (d.night_until !== undefined && s.t >= s.time(d.night_until)); day.visible = light; night.visible = !light; };
    },
  },
  // A hotel bathroom, all tiles.
  bath: {
    light: { key: "#FFF4E0", sky: "#EAF6F8", ground: "#9FB6B8", fill: 1.75, power: 2.1, from: [-4, 8, 7] },
    build(scene, s, d) {
      ground(scene, paint2d("floor-bath", 256, 256, (c) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? "#F2F4EE" : "#33434C"; c.fillRect(x * 64, y * 64, 64, 64); } }), 30, 10);
      wall(scene, 20, 8, 0, 4, -1.6, paint2d("wall-bath", 2000, 800, (c) => { c.fillStyle = "#A9D6D2"; c.fillRect(0, 0, 2000, 800); for (let y = 0; y < 800; y += 40) for (let x = 0; x < 2000; x += 40) { c.fillStyle = `rgba(255,255,255,${0.1 + 0.25 * U.hash(x, y)})`; c.fillRect(x + 2, y + 2, 36, 36); } c.fillStyle = "#2F7F8C"; c.fillRect(0, 440, 2000, 34); }));
      at(drum(0.03, 1.1, "#C9D3D6"), 2.2, 1.7, -1.45, scene).rotation.z = Math.PI / 2; at(box(0.85, 1.0, 0.06, "#FFFDF4"), 2.2, 1.24, -1.4, scene); at(box(0.85, 0.12, 0.07, "#C8321E", { line: 0 }), 2.2, 0.92, -1.4, scene); at(box(3.2, 0.5, 1.3, "#F6F8F4"), -0.2, 0.25, -0.75, scene);
    },
  },
});

Object.assign(CARDS, {
  // What a tester shows: stripes of light across the round mirror. bend: 0 straight, 1 badly bent. rough: true for a grainy picture.
  stripes(c, v, w, h) {
    panel(c, 3, 3, w - 6, h - 6, "#0E1420", 7, 10); const r = Math.min(w, h) * 0.44, x0 = w / 2, y0 = h / 2, b = v.bend || 0; c.save(); c.beginPath(); c.arc(x0, y0, r, 0, 7); c.clip(); c.fillStyle = "#16241F"; c.fillRect(0, 0, w, h);
    const n = 17; for (let i = -n; i <= n; i++) { const pts = []; for (let k = 0; k <= 40; k++) { const u = -1 + k / 20, y = (i / n) * 1.6, q = u * u + y * y * 0.6; pts.push([x0 + u * r, y0 + r * (y + b * 0.3 * (q * q - 1.05 * q) * (y >= 0 ? 1.5 : 1.1) + (v.wobble || 0) * 0.05 * Math.sin(u * 5 + i))]); } curve(c, pts, "#7CF0A8", r * 0.052); }
    c.restore(); c.beginPath(); c.arc(x0, y0, r, 0, 7); c.lineWidth = 5; c.strokeStyle = "#7CF0A8"; c.stroke(); blob(c, x0, y0, r * 0.23, r * 0.23, "#0E1420", 5);
  },
  // One star twice, before and after the repair: a spread-out burr on the left, a point on the right.
  starpair(c, v, w, h) {
    panel(c, 3, 3, w - 6, h - 6, "#15161C", 7, 8); const r = h * 0.34, y = h * 0.44;
    for (const x of [w * 0.27, w * 0.73]) { c.fillStyle = "#05060B"; c.fillRect(x - w * 0.21, y - r * 1.12, w * 0.42, r * 2.24); }
    c.lineWidth = 3; for (let i = 0; i < 130; i++) { const a = U.hash(i, 1) * 6.283, q = r * (0.45 + 0.55 * U.hash(i, 2)); c.strokeStyle = `rgba(235,240,255,${0.12 + 0.3 * U.hash(i, 3)})`; c.beginPath(); c.moveTo(w * 0.27 + Math.cos(a) * r * 0.1, y + Math.sin(a) * r * 0.1); c.lineTo(w * 0.27 + Math.cos(a) * q, y + Math.sin(a) * q); c.stroke(); }
    for (const [x, q] of [[w * 0.27, r * 0.2], [w * 0.73, r * 0.13]]) { c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
    for (const [x, word] of [[w * 0.27, "before"], [w * 0.73, "after"]]) say(c, word, x, h * 0.9, { size: 34, width: 200, align: "center", valign: "middle", fam: TYPE, color: "#fff", boil: 0 });
  },
  // Glenn's framed wedding photo, a bit out of focus. label: the words on its little label.
  blurry(c, v, w, h) { panel(c, 3, 3, w - 6, h - 6, "#7A4B2C", 7, 8); c.save(); c.beginPath(); c.rect(34, 34, w - 68, h - 68); c.clip(); c.filter = "blur(11px)"; c.fillStyle = "#BFD9C4"; c.fillRect(0, 0, w, h); c.fillStyle = "#8FAE74"; c.fillRect(0, h * 0.68, w, h); [["#3F4A66", "#E8B894"], ["#FBF4E4", "#E8B48E"], ["#A9CDB4", "#F0C4A0"], ["#7A5BA6", "#D99A6C"], ["#E8718D", "#D08E64"], ["#8E6BB0", "#EBC0A0"]].forEach(([a, b], i) => { const x = 85 + i * ((w - 170) / 5), y = h * (0.42 + 0.05 * (i % 2)); c.fillStyle = a; c.beginPath(); c.ellipse(x, y + h * 0.3, 42, h * 0.24, 0, 0, 7); c.fill(); c.fillStyle = b; c.beginPath(); c.arc(x, y, 32, 0, 7); c.fill(); }); c.filter = "none"; c.restore(); if (v.label && (v.label_on ?? 1) > 0.5) { panel(c, w / 2 - 170, h - 60, 340, 46, "#FFFDF4", 4, 6); say(c, v.label, w / 2, h - 38, { size: 32, width: 320, align: "center", valign: "middle", fam: TYPE, color: INK, boil: 0 }); } },
});
// More drawings for the `card` model, on a sheet 600 wide.
Object.assign(CARDS, {
  // The island from above, with the sheltered air behind it. rough: 0 to 1 shows the rough air to the north and south. go: 0 to 1, how far the plane has gone out through the gap.
  windmap(c, v, w, h) {
    panel(c, 3, 3, w - 6, h - 6, "#2F7FA8", 7, 10); c.save(); c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 6); c.clip(); const m = h / 2, x1 = w - 130, r = clamp(v.rough || 0);
    c.fillStyle = "#6FB4CF"; c.beginPath(); c.moveTo(x1, m - 62); c.lineTo(0, m - 46); c.lineTo(0, m + 46); c.lineTo(x1, m + 62); c.fill();
    c.globalAlpha = r; for (const k of [-1, 1]) for (let i = 0; i < 4; i++) for (let q = 0; q < 6; q++) { const x = 40 + q * 78 + 20 * (i % 2), y = m + k * (92 + i * 34); curve(c, [[x + 26, y - 9], [x + 8, y - 13], [x, y], [x + 14, y + 11], [x + 30, y + 3], [x + 58, y - 3]], "rgba(255,255,255,0.92)", 6); } c.globalAlpha = 1;
    shapePath(c, [[x1 - 8, m - 74], [x1 + 44, m - 108], [w + 30, m - 100], [w + 40, m + 100], [x1 + 50, m + 112], [x1 - 4, m + 70], [x1 - 22, m]]); inked(c, "#7FA864", 8);
    say(c, "island", x1 + 68, m, { size: 34, width: 130, align: "center", valign: "middle", fam: NOTE, color: INK, boil: 0 }); if (r > 0.5) for (const y of [38, h - 38]) say(c, "ROUGH", 250, y, { size: 38, width: 300, align: "center", valign: "middle", fam: BIG, color: "#FFE14A", stroke: INK, strokeW: 9, boil: 0 });
    say(c, "SHELTERED", 210, m + 30, { size: 26, width: 320, align: "center", valign: "middle", fam: BIG, color: "#17465E", boil: 0 });
    const x = lerp(x1 - 60, 70, clamp(v.go || 0)), y = m - 16; stroke2(c, [[x1 - 40, y], [x + 16, y]], "#FFFDF4", 4); c.fillStyle = "#F6F4EC"; c.beginPath(); c.roundRect(x - 7, y - 40, 14, 80, 4); inked(c, "#F6F4EC", 5); c.fillStyle = "#E8672C"; for (const k of [-24, 0, 24]) c.fillRect(x - 13, y + k - 3, 8, 6); c.restore();
  },
  // What the camera on the wing tip sees. high: 0 the usual view along the wing, 1 looking down on the middle of the plane. label.
  camview(c, v, w, h) {
    panel(c, 3, 3, w - 6, h - 6, "#1B1C22", 8, 14); c.save(); c.beginPath(); c.roundRect(20, 20, w - 40, h - 40, 10); c.clip(); const k = clamp(v.high || 0), hz = lerp(h * 0.42, -h * 0.5, k); c.fillStyle = "#A9D6EA"; c.fillRect(0, 0, w, h); c.fillStyle = "#2F7FA8"; c.fillRect(0, hz, w, h * 2); stroke2(c, [[0, hz], [w, hz]], "#E9F6FA", 5);
    const near = [[w * 0.12, h * 1.05], [w * 0.88, h * 1.05]], far = [[lerp(w * 0.44, w * 0.34, k), lerp(h * 0.4, h * 0.1, k)], [lerp(w * 0.56, w * 0.66, k), lerp(h * 0.4, h * 0.1, k)]], P = (a, b) => { const l = [lerp(near[0][0], far[0][0], b), lerp(near[0][1], far[0][1], b)], r = [lerp(near[1][0], far[1][0], b), lerp(near[1][1], far[1][1], b)]; return [lerp(l[0], r[0], a), lerp(l[1], r[1], a)]; }, E = (b) => 1 - (1 - b) ** 2.2;
    shapePath(c, [P(0, 0), P(1, 0), P(1, 1), P(0, 1)]); inked(c, "#E9EEF0", 7); for (let i = 0; i < 9; i++) for (let q = 0; q < 4; q++) { c.beginPath(); [[q / 4 + 0.03, i / 9 + 0.012], [(q + 1) / 4 - 0.03, i / 9 + 0.012], [(q + 1) / 4 - 0.03, (i + 1) / 9 - 0.012], [q / 4 + 0.03, (i + 1) / 9 - 0.012]].forEach(([a, b], n) => (n ? c.lineTo(...P(a, E(b))) : c.moveTo(...P(a, E(b))))); c.closePath(); c.fillStyle = (i + q) % 2 ? "#26407A" : "#1E3363"; c.fill(); }
    if (k > 0.3) { c.globalAlpha = clamp((k - 0.3) * 2); c.beginPath(); c.roundRect(w * 0.42, h * 0.16, w * 0.16, h * 0.15, 6); inked(c, "#F2B84B", 6); c.globalAlpha = 1; } c.restore(); blob(c, 44, 44, 9, 9, "#E3170A", 0); say(c, v.label || "WING TIP", 62, 30, { size: 26, width: 300, fam: TYPE, color: "#fff", stroke: "rgba(0,0,0,0.6)", strokeW: 5, boil: 0 });
  },
});

// One function per scene type. Each draws one frame into the box {x, y, w, h}.
const cards = { fill: C.sheet, tear: 2.5 };

const TYPES = {
  // The 3D stage. See docs/stage.md. Without a `set` only the overlay is drawn, for photographs and footage that fill the frame.
  stage(s, b, d) {
    const { ctx } = s;
    s.end = s.scene.end;
    ctx.fillStyle = "#15110F"; ctx.fillRect(0, 0, G.W, G.H);
    if (d.set) { if (Stage.now?.id !== s.id) { Stage.now?.theatre.dispose(); Stage.now = { id: s.id, theatre: new Theatre(s, d) }; } Stage.now.theatre.draw(ctx); }
    overlay(s, d);
  },

  statement(s, b, d) {
    const { ctx, tall } = s, size = Math.min(d.size || 118, tall ? 110 : 170);
    const o = { size, min: 48, width: b.w * 0.92, height: b.h * (d.sub ? 0.62 : 0.86), fam: BIG, leading: 1.1, align: "center" };
    const f = fit(ctx, d.text, o), cx = b.x + b.w / 2, top = b.y + (b.h - f.height - (d.sub ? 150 : 0)) / 2;
    pop(s, s.start + 0.05, cx, top + f.height / 2, () => {
      say(ctx, d.text, cx, top, { ...o, color: tone(d.tone) });
      const w = f.widest * 0.5 * soft((s.t - s.start - 0.4) / 0.5);
      if (w > 4) G.line(ctx, [[cx - w, top + f.height + 24], [cx + w, top + f.height + 14]], { color: tone(d.tone, C.alert) === C.ink ? C.gold : C.alert, lw: 14, seed: 5 });
    });
    if (d.sub) label(s, d.sub, cx, top + f.height + 116, s.time(d.sub_at) + 0.2, { size: tall ? 56 : 60, rot: -0.012, width: b.w * 0.86 });
  },

  timeline(s, b, d) {
    const { ctx, tall, t } = s, events = d.events, n = events.length, lo = events[0].pos, hi = events[n - 1].pos;
    // True to scale where there is room; events too close to read are pushed apart.
    const spread = (from, to, gap) => {
      const at = events.map((e, i) => from + (to - from) * (d.even || hi === lo ? i / Math.max(1, n - 1) : (e.pos - lo) / (hi - lo)));
      const least = Math.min(gap, (to - from) / Math.max(1, n - 1));
      for (let i = 1; i < n; i++) at[i] = Math.max(at[i], at[i - 1] + least);
      for (let i = n - 1; i >= 0; i--) at[i] = Math.min(at[i], to - (n - 1 - i) * least);
      return at;
    };
    if (tall) {
      const x = b.x + 40, y1 = b.y + b.h - 90, ys = spread(b.y + 40, y1, 150), p = soft((t - s.start) / 1.2);
      G.line(ctx, [[x, b.y], [x, lerp(b.y, y1 + 30, p)]], { lw: 9, seed: 2 });
      events.forEach((e, i) => pop(s, s.time(e.at), x, ys[i], () => {
        G.ellipse(ctx, x, ys[i], 20, 20, { fill: tone(e.tone), lw: 5, seed: i });
        say(ctx, e.date, x + 56, ys[i] - 40, { size: 50, width: b.w - 110, fam: BIG, color: tone(e.tone) });
        say(ctx, e.label, x + 56, ys[i] + 16, { size: 42, width: b.w - 110, height: 96 });
      }));
      return;
    }
    const x0 = b.x + 30, edge = b.x + b.w, y = b.y + b.h * 0.5, xs = spread(x0, edge - 300, 190), p = soft((t - s.start) / 1.4);
    G.line(ctx, [[x0 - 20, y], [lerp(x0, edge, p), y]], { lw: 10, seed: 2 });
    events.forEach((e, i) => {
      const x = xs[i], up = i % 2 === 0, room = Math.min(480, (i + 2 < n ? xs[i + 2] : edge) - x - 30), color = tone(e.tone);
      pop(s, s.time(e.at), x, y, () => {
        G.line(ctx, [[x, y], [x, up ? y - 84 : y + 84]], { color, lw: 6, seed: 20 + i }); G.ellipse(ctx, x, y, 19, 19, { fill: color, lw: 5, seed: 30 + i });
        const words = fit(ctx, e.label, { size: 46, width: room, height: 190 }), date = fit(ctx, e.date, { size: 50, width: room, fam: BIG }), top = up ? y - 100 - words.height - date.height : y + 96;
        say(ctx, e.date, x, top, { size: 50, width: room, fam: BIG, color });
        say(ctx, e.label, x, top + date.height, { size: 46, width: room, height: 190 });
      });
    });
  },

  map(s, b, d) {
    const { ctx, t } = s, us = d.region === "us", atlas = us ? s.show.atlas.us : s.show.atlas.world, [west, south, east, north] = d.bounds;
    if (!s.memo.land) {
      const frame = { type: "MultiPoint", coordinates: [[west, south], [east, south], [east, north], [west, north], [(west + east) / 2, north], [(west + east) / 2, south]] };
      s.memo.projection = d3.geoConicEqualArea().parallels([south + (north - south) / 6, north - (north - south) / 6]).rotate([-(west + east) / 2, 0]).fitExtent([[b.x, b.y], [b.x + b.w, b.y + b.h]], frame);
      s.memo.land = topojson.feature(atlas, us ? atlas.objects.states : atlas.objects.countries);
    }
    const { projection, land } = s.memo;
    cached(ctx, `map-${s.id}`, (c) => {
      G.tornPaper(c, b.x - 14, b.y - 14, b.w + 28, b.h + 28, { ...cards, seed: 4 });
      c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip();
      c.fillStyle = "#BFD8DE"; c.fillRect(b.x, b.y, b.w, b.h); G.hatch(c, [b.x, b.y, b.x + b.w, b.y + b.h], { color: "rgba(50,90,110,0.10)", gap: 18, angle: 0.05 });
      c.beginPath(); d3.geoPath(projection, c)(land); c.fillStyle = "#F0DDAE"; c.fill(); c.lineJoin = "round"; c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke(); c.globalAlpha = 0.25; c.translate(1.5, -1.5); c.stroke();
      c.restore();
    });
    if (d.route) { const p = soft((t - s.time(d.route.at)) / (d.route.dur || 2)), pts = subdivide(d.route.points.map((q) => projection(q))); if (p > 0) { const part = partOf(pts, p); ctx.save(); ctx.setLineDash([26, 20]); G.line(ctx, part, { color: C.alert, lw: 9, seed: 6 }); ctx.restore(); if (d.route.icon) { ctx.save(); ctx.translate(...part.at(-1)); ctx.scale(0.42, 0.42); PROPS[d.route.icon](s, {}, 0, 8); ctx.restore(); } } }
    for (const [i, q] of (d.points || []).entries()) {
      const [x, y] = projection(q.lonlat), at = s.time(q.at), left = x > b.x + b.w * 0.6, color = tone(q.tone, C.alert);
      pop(s, at, x, y, () => {
        const ring = ((t - at) % 1.8) / 1.8;
        ctx.save(); ctx.globalAlpha *= 1 - ring; G.ellipse(ctx, x, y, 16 + 54 * ring, 16 + 54 * ring, { stroke: color, lw: 5, seed: i, second: false }); ctx.restore();
        G.poly(ctx, [[x, y], [x - 22, y - 44], [x, y - 66], [x + 22, y - 44]], { fill: color, lw: 5, seed: i, step: 14 });
        say(ctx, q.label, x + (left ? -40 : 40), y - 30, { size: 50, width: b.w * 0.42, align: left ? "right" : "left", valign: "middle", stroke: "#F0DDAE", strokeW: 12 });
      });
    }
  },

  // Drawing items on a 1000 x 1000 board, scaled to fit, with optional notes beside it.
  cutaway(s, b, d) {
    const { ctx, tall } = s, notes = tall ? [] : d.notes || [], area = notes.length ? { x: b.x, w: b.w * 0.56 } : b;
    const e = (s.memo.extent ??= extent(d.items)), k = Math.min(area.w / e.w, b.h / e.h, 1.15);
    ctx.save();
    ctx.translate(area.x + area.w / 2 - (e.x + e.w / 2) * k, b.y + b.h / 2 - (e.y + e.h / 2) * k); ctx.scale(k, k);
    d.items.forEach((it, i) => drawItem(s, it, i));
    ctx.restore();
    let top = b.y + 20;
    const x = b.x + b.w * 0.6, width = b.w * 0.4;
    for (const q of notes) {
      const o = { size: q.big ? 76 : 50, min: q.big ? 44 : 34, width, height: b.y + b.h - top, fam: q.big ? BIG : HAND, color: tone(q.tone) }, y = top;
      pop(s, s.time(q.at), x + width / 2, y + 40, () => say(ctx, q.text, x, y, o), { from: 0.8 });
      top += fit(ctx, q.text, o).height + (q.big ? 14 : 34);
    }
  },

  // A free drawing on a 1400 x 800 stage beside the host, or on the whole 1920 x 1080 frame with `full`.
  sketch(s, b, d) {
    const { ctx } = s, tight = d.full && s.tall, [w, h] = tight ? [1440, 1080] : d.full ? [1920, 1080] : [1400, 800], f = d.full && !tight ? { x: 0, y: 0, w: G.W, h: G.H } : b, k = Math.min(f.w / w, f.h / h);
    ctx.save();
    const jolt = d.shake_at ? 34 * Math.exp(-Math.max(0, s.t - s.time(d.shake_at)) * 4) * (s.t >= s.time(d.shake_at)) : 0;
    ctx.translate(f.x + (f.w - w * k) / 2 + U.noise1(s.t * 30, 1) * jolt, f.y + (f.h - h * k) / 2 + U.noise1(s.t * 30, 2) * jolt); ctx.scale(k, k);
    if (tight) ctx.translate(d.host === false ? -240 : -480, 0); // Shorts: leave out the side where the host would stand.
    d.items.forEach((it, i) => drawItem(s, it, i));
    ctx.restore();
  },

  comparison(s, b, d) {
    const { ctx, tall } = s, gap = tall ? 34 : 50, w = tall ? b.w : (b.w - gap) / 2, h = tall ? (b.h - gap) / 2 : b.h;
    [d.left, d.right].forEach((side, i) => {
      const x = b.x + (tall ? 0 : i * (w + gap)), y = b.y + (tall ? i * (h + gap) : 0), color = tone(side.tone);
      pop(s, s.time(side.at) - (side.at ? 0 : -0.1 - i * 0.15), x + w / 2, y + h / 2, () => {
        G.tornPaper(ctx, x, y, w, h, { ...cards, seed: 50 + i }); G.tape(ctx, x + w / 2, y, 130, 34, 0.03, i + 2);
        // Wide: title, drawing, caption stacked. Tall: words on the left, drawing on the right.
        const beside = tall && side.items, words = beside ? w * 0.42 : w - 64, foot = side.caption && !beside ? 100 : 24;
        say(ctx, side.title, x + 32, y + 34, { size: 56, width: words, height: beside ? 130 : 76, min: 30, fam: BIG, color });
        const area = h - 120 - foot;
        if (side.items) {
          const k = (beside ? Math.min(h - 40, w * 0.52) : Math.min(area, w - 60)) / 1000, keep = s.labels;
          ctx.save(); ctx.translate(beside ? x + w - 1000 * k - 20 : x + (w - 1000 * k) / 2, beside ? y + (h + 10 - 1000 * k) / 2 : y + 116); ctx.scale(k, k);
          s.labels = beside ? 1.5 : 1.25; side.items.forEach((it, j) => drawItem(s, it, j + i * 40)); s.labels = keep; ctx.restore();
        }
        if (side.value) say(ctx, side.value, x + w / 2, y + 116 + area / 2, { size: 130, min: 48, width: w - 64, height: area, fam: BIG, valign: "middle", align: "center", color });
        if (side.caption) say(ctx, side.caption, x + 32, y + h - 24, { size: 44, width: words, height: beside ? h - 200 : 100, valign: "bottom" });
      }, { from: 0.8 });
    });
  },

  chart(s, b, d) {
    const { ctx, tall, t } = s, max = d.max || Math.max(...d.bars.map((r) => r.value)), row = b.h / d.bars.length;
    d.bars.forEach((r, i) => {
      const at = s.time(r.at), y = b.y + i * row, color = tone(r.tone), shown = r.display || `${r.value}${d.unit ? " " + d.unit : ""}`, big = Math.min(84, row * 0.34);
      const room = G.measure(ctx, shown, big, BIG, 400) + 30, full = Math.max(12, (r.value / max) * (b.w - room));
      pop(s, at, b.x + 200, y + row * 0.5, () => {
        say(ctx, r.label, b.x, y, { size: Math.min(tall ? 52 : 56, row * 0.3), width: b.w, height: row * 0.36 });
        const w = full * ease.outCubic(clamp((t - at) / 1));
        if (w > 12) G.rrect(ctx, b.x, y + row * 0.4, w, row * 0.36, 8, { fill: color, lw: 7, seed: 60 + i, hatch: HATCH });
        if (t > at + 0.6) say(ctx, shown, b.x + full + 24, y + row * 0.58, { size: big, min: 36, width: room, fam: BIG, valign: "middle", color });
      }, { from: 0.9 });
    });
  },

  document(s, b, d) {
    const { ctx, tall, t } = s, w = tall ? b.w : b.w * 0.94, x = b.x + (b.w - w) / 2, pad = tall ? 46 : 80, cx = x + w / 2, cy = b.y + b.h / 2;
    pop(s, s.start, cx, cy, () => {
      ctx.translate(cx, cy); ctx.rotate(-0.012); ctx.translate(-cx, -cy);
      G.tornPaper(ctx, x, b.y, w, b.h, { ...cards, seed: 61 }); G.tape(ctx, x + 60, b.y + 6, 130, 36, -0.5, 4); G.tape(ctx, x + w - 60, b.y + 6, 130, 36, 0.5, 6);
      say(ctx, d.label, x + pad, b.y + 46, { size: 36, width: w - 2 * pad, height: 90, color: C.muted });
      G.line(ctx, [[x + pad, b.y + 146], [x + w - pad, b.y + 144]], { color: C.line, lw: 4, seed: 7 });
      const quote = `“${d.quote}”`, o = { size: tall ? 60 : 66, min: 32, width: w - 2 * pad, height: b.h - 210, fam: TYPE, leading: 1.32 }, f = fit(ctx, quote, o), y0 = b.y + 146 + (b.h - 146 - f.height) / 2, step = f.size * f.leading;
      if (d.highlight) {
        const from = quote.indexOf(d.highlight);
        if (from < 0) throw new Error(`highlight is not in the quote: ${d.highlight}`);
        let seen = 0, marks = 0;
        f.lines.forEach((l, i) => {
          const a = Math.max(from, seen) - seen, z = Math.min(from + d.highlight.length, seen + l.length) - seen;
          if (z > a) {
            const hx = x + pad + G.measure(ctx, l.slice(0, a), f.size, TYPE, 700), hw = G.measure(ctx, l.slice(a, z), f.size, TYPE, 700), p = soft((t - s.time(d.highlight_at) - 0.4 - marks++ * 0.4) / 0.4);
            if (p > 0) { ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "#FFE36B"; ctx.beginPath(); G.path(ctx, G.wobble(G.rrPts(hx - 8, y0 + i * step + f.size * 0.05, Math.max(8, (hw + 16) * p), f.size * 1.05, 10), 9, 2)); ctx.fill(); ctx.restore(); }
          }
          seen += l.length + 1;
        });
      }
      say(ctx, quote, x + pad, y0, { ...o, boil: 0 });
    }, { from: 0.85 });
  },

  // One or more prints or clips, each covering the last. `shots`: asset, at, caption, focus, from.
  archive_image(s, b, d, assets) {
    const shots = d.shots || [{ ...d, asset: assets[0] }], ctx = s.ctx;
    let last = 0;
    shots.forEach((q, i) => { if (s.t >= s.time(q.at)) last = i; });
    for (const i of [last - 1, last]) {
      const q = shots[i];
      if (!q || (i < last && s.t > s.time(shots[last].at) + 0.25)) continue; // The new print has landed on the old one.
      const at = s.time(q.at), video = !!q.key, media = video ? { width: 4, height: 2.9 } : picture(s, q);
      const room = video ? { w: b.w * 0.8, h: b.h * 0.8 } : { w: b.w - 60, h: b.h - 60 }, k = Math.min(room.w / media.width, room.h / media.height), h = q.h || media.height * k, w = Math.min(room.w, media.width * k);
      const it = { ...q, x: b.x + b.w / 2 - (video ? w * 0.05 : 0), y: b.y + b.h / 2 + (video ? 40 : 0), w, h };
      pop(s, at, it.x, it.y, () => (video ? clip(s, it, at) : photo(s, it, at)), { from: 1.25, dur: 0.25 });
    }
  },
};

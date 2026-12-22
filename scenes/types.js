// One function per scene type. Each draws into `g` inside the box {x, y, w, h} and registers its motion on ctx.
const TYPES = {
  statement(ctx, g, b, d) {
    const size = d.size || (ctx.tall ? 120 : 132);
    const node = text(g, b.x, b.y + b.h / 2, d.text, { size, min: 60, width: b.w * (ctx.tall ? 1 : 0.86), height: b.h * 0.8, family: DISPLAY, weight: 600, leading: 1.02, valign: "middle", fill: tone(d.tone) });
    const bottom = node.box.bottom;
    reveal(ctx, node, ctx.start + 0.05, { dy: 26 });
    if (d.sub) reveal(ctx, text(g, b.x, bottom + 44, d.sub, { size: 42, width: b.w * 0.8, height: b.y + b.h - bottom - 44, fill: C.muted }), ctx.time(d.sub_at) + 0.3);
  },

  timeline(ctx, g, b, d) {
    const events = d.events, lo = events[0].pos, hi = events[events.length - 1].pos, n = events.length;
    // True to scale where there is room; events too close to read are pushed apart.
    const spread = (from, to, gap) => {
      const at = events.map((e, i) => from + (to - from) * (d.even || hi === lo ? i / Math.max(1, n - 1) : (e.pos - lo) / (hi - lo)));
      const least = Math.min(gap, (to - from) / Math.max(1, n - 1));
      for (let i = 1; i < n; i++) at[i] = Math.max(at[i], at[i - 1] + least);
      for (let i = n - 1; i >= 0; i--) at[i] = Math.min(at[i], to - (n - 1 - i) * least);
      return at;
    };
    if (ctx.tall) {
      const x = b.x + 30, y0 = b.y + 50, y1 = b.y + b.h - 130, ys = spread(y0, y1, 175);
      trace(ctx, el("path", { d: `M${x} ${y0}V${y1}`, stroke: C.ink, "stroke-width": 6, fill: "none" }, g), ctx.start, 1.2);
      events.forEach((e, i) => {
        const y = ys[i], c = tone(e.tone), k = el("g", {}, g);
        el("circle", { cx: x, cy: y, r: 16, fill: c }, k);
        text(k, x + 56, y - 36, e.date, { size: 58, width: b.w - 90, family: DISPLAY, weight: 600, fill: c });
        text(k, x + 56, y + 30, e.label, { size: 40, width: b.w - 90, height: 96 });
        reveal(ctx, k, ctx.time(e.at));
      });
      return;
    }
    const x0 = b.x + 20, edge = b.x + b.w, y = b.y + b.h * 0.52, xs = spread(x0, edge - 330, 190);
    trace(ctx, el("path", { d: `M${x0} ${y}H${edge}`, stroke: C.ink, "stroke-width": 6, fill: "none" }, g), ctx.start, 1.4);
    events.forEach((e, i) => {
      const x = xs[i], c = tone(e.tone), up = i % 2 === 0, k = el("g", {}, g);
      const room = Math.min(520, (i + 2 < n ? xs[i + 2] : edge) - x - 30);
      el("path", { d: `M${x} ${y}V${up ? y - 90 : y + 90}`, stroke: c, "stroke-width": 4 }, k);
      el("circle", { cx: x, cy: y, r: 15, fill: c }, k);
      const label = text(k, x, up ? y - 110 : y + 176, e.label, { size: 38, width: room, height: 190, valign: up ? "bottom" : "top" });
      const over = up ? y - 110 - label.box.height : y + 176;
      text(k, x, over - 8, e.date, { size: 62, min: 40, width: room, family: DISPLAY, weight: 600, fill: c, valign: "bottom" });
      reveal(ctx, k, ctx.time(e.at), { dy: up ? 20 : -20 });
    });
  },

  map(ctx, g, b, d) {
    const us = d.region === "us";
    const atlas = us ? ctx.atlas.us : ctx.atlas.world;
    const land = topojson.feature(atlas, us ? atlas.objects.states : atlas.objects.countries);
    const [west, south, east, north] = d.bounds;
    const frame = { type: "MultiPoint", coordinates: [[west, south], [east, south], [east, north], [west, north], [(west + east) / 2, north], [(west + east) / 2, south]] };
    const projection = d3.geoConicEqualArea().parallels([south + (north - south) / 6, north - (north - south) / 6]).rotate([-(west + east) / 2, 0]).fitExtent([[b.x, b.y], [b.x + b.w, b.y + b.h]], frame);
    const clip = `clip-${ctx.id}`;
    el("rect", { x: b.x, y: b.y, width: b.w, height: b.h }, el("clipPath", { id: clip }, g));
    const layer = el("g", { "clip-path": `url(#${clip})` }, g);
    el("rect", { x: b.x, y: b.y, width: b.w, height: b.h, fill: C.steel }, layer);
    el("path", { d: d3.geoPath(projection)(land), fill: C.sheet, stroke: C.line, "stroke-width": 2 }, layer);
    if (d.route) {
      const pts = d.route.points.map((p) => projection(p));
      trace(ctx, el("path", { d: "M" + pts.map((p) => p.join(" ")).join("L"), fill: "none", stroke: C.alert, "stroke-width": 7 }, layer), ctx.time(d.route.at), d.route.dur || 2);
    }
    for (const p of d.points || []) {
      const [x, y] = projection(p.lonlat), at = ctx.time(p.at), c = tone(p.tone, C.alert), k = el("g", {}, g);
      const ring = el("circle", { cx: x, cy: y, r: 14, fill: "none", stroke: c, "stroke-width": 4 }, g);
      ctx.on((t) => { const p2 = ((t - at) % 2.4) / 2.4; ring.setAttribute("r", 14 + 50 * Math.max(0, p2)); ring.setAttribute("opacity", t < at ? 0 : 1 - p2); });
      el("circle", { cx: x, cy: y, r: 13, fill: c }, k);
      const left = x > b.x + b.w * 0.6;
      text(k, x + (left ? -32 : 32), y, p.label, { size: 44, width: b.w * 0.42, anchor: left ? "end" : "start", valign: "middle", weight: 700 });
      reveal(ctx, k, at);
    }
  },

  cutaway(ctx, g, b, d) {
    const notes = ctx.tall ? [] : d.notes || [];
    // Fit the drawing to the space beside the notes, whatever part of the board it uses.
    const area = notes.length ? { x: b.x + b.w * 0.46, w: b.w * 0.54 } : { x: b.x, w: b.w };
    ctx.labelScale = ctx.tall ? 1.1 : 1;
    const drawing = el("g", {}, g);
    board(ctx, drawing, d.items);
    const u = ctx.extent(drawing), scale = Math.min(area.w / u.width, b.h / u.height, 1.15);
    drawing.setAttribute("transform", `translate(${area.x + area.w / 2 - (u.x + u.width / 2) * scale} ${b.y + b.h / 2 - (u.y + u.height / 2) * scale}) scale(${scale})`);
    let top = b.y + 20;
    const width = b.w * 0.42;
    for (const note of notes) {
      const k = el("g", {}, g), c = tone(note.tone);
      const label = text(k, b.x, top, note.text, { size: note.big ? 100 : 46, min: note.big ? 60 : 34, width, height: b.y + b.h - top, fill: c, family: note.big ? DISPLAY : BODY, weight: note.big ? 600 : 500 });
      top = label.box.bottom + (note.big ? 14 : 38);
      reveal(ctx, k, ctx.time(note.at));
    }
  },

  comparison(ctx, g, b, d) {
    const gap = ctx.tall ? 30 : 60, w = ctx.tall ? b.w : (b.w - gap) / 2, h = ctx.tall ? (b.h - gap) / 2 : b.h;
    [d.left, d.right].forEach((side, i) => {
      const x = b.x + (ctx.tall ? 0 : i * (w + gap)), y = b.y + (ctx.tall ? i * (h + gap) : 0), k = el("g", {}, g), c = tone(side.tone);
      el("rect", { x, y, width: w, height: h, fill: C.sheet, stroke: C.line, "stroke-width": 2 }, k);
      el("rect", { x, y, width: w, height: 10, fill: c }, k);
      // Wide: title, drawing, caption stacked. Tall: words on the left, drawing on the right.
      const beside = ctx.tall && side.items, words = beside ? w * 0.42 : w - 64, foot = side.caption && !beside ? 96 : 24;
      text(k, x + 32, y + 34, side.title, { size: 60, width: words, height: beside ? 130 : 72, min: 36, family: DISPLAY, weight: 600, fill: c });
      const area = h - 120 - foot;
      if (side.items) {
        const s = (beside ? Math.min(h - 40, w * 0.52) : Math.min(area, w - 60)) / 1000;
        const px = beside ? x + w - 1000 * s - 20 : x + (w - 1000 * s) / 2, py = beside ? y + (h + 10 - 1000 * s) / 2 : y + 116;
        ctx.labelScale = beside ? 1.5 : 1.15;
        board(ctx, el("g", { transform: `translate(${px} ${py}) scale(${s})` }, k), side.items);
      }
      if (side.value) text(k, x + 32, y + 120 + area / 2, side.value, { size: 210, min: 80, width: w - 64, height: area, family: DISPLAY, weight: 600, valign: "middle", fill: c });
      if (side.caption) text(k, x + 32, y + h - 24, side.caption, { size: 38, width: words, height: beside ? h - 200 : 90, valign: "bottom" });
      reveal(ctx, k, ctx.time(side.at));
    });
  },

  chart(ctx, g, b, d) {
    const max = d.max || Math.max(...d.bars.map((r) => r.value)), row = b.h / d.bars.length, size = Math.min(ctx.tall ? 54 : 50, row * 0.3);
    d.bars.forEach((r, i) => {
      const at = ctx.time(r.at), y = b.y + i * row, c = tone(r.tone), k = el("g", {}, g);
      text(k, b.x, y, r.label, { size, width: b.w, height: row * 0.36 });
      const shown = r.display || `${r.value}${d.unit ? " " + d.unit : ""}`, big = Math.min(96, row * 0.4);
      const room = measure(shown, big, DISPLAY, 600) + 30, bar = el("rect", { x: b.x, y: y + row * 0.4, height: row * 0.38, fill: c, width: 0 }, k);
      const full = Math.max(6, (r.value / max) * (b.w - room));
      ctx.on((t) => bar.setAttribute("width", (full * ease((t - at) / 1)).toFixed(1)));
      const value = text(k, b.x + full + 22, y + row * 0.59, shown, { size: big, min: 40, width: room, family: DISPLAY, weight: 600, valign: "middle", fill: c });
      reveal(ctx, value, at + 0.5);
      reveal(ctx, k, at);
    });
  },

  document(ctx, g, b, d) {
    const w = ctx.tall ? b.w : b.w * 0.8, x = b.x + (b.w - w) / 2, k = el("g", {}, g), pad = ctx.tall ? 50 : 84;
    el("rect", { x: x + 12, y: b.y + 12, width: w, height: b.h, fill: C.line }, k);
    el("rect", { x, y: b.y, width: w, height: b.h, fill: C.sheet }, k);
    text(k, x + pad, b.y + 50, d.label, { size: 36, width: w - 2 * pad, height: 90, fill: C.muted });
    el("path", { d: `M${x + pad} ${b.y + 146}H${x + w - pad}`, stroke: C.line, "stroke-width": 3 }, k);
    const quote = `“${d.quote}”`, width = w - 2 * pad, height = b.h - 240;
    let size = ctx.tall ? 74 : 78;
    while (size > 34 && wrap(quote, width, size, BODY, 500).length * size * 1.3 > height) size--;
    const lines = wrap(quote, width, size, BODY, 500), y0 = b.y + 146 + (b.h - 146 - lines.length * size * 1.3) / 2;
    if (d.highlight) {
      const from = quote.indexOf(d.highlight);
      if (from < 0) throw new Error(`highlight is not in the quote: ${d.highlight}`);
      let seen = 0, k2 = 0;
      lines.forEach((l, i) => {
        const a = Math.max(from, seen) - seen, z = Math.min(from + d.highlight.length, seen + l.length) - seen;
        if (z > a) {
          const hx = x + pad + measure(l.slice(0, a), size, BODY, 500), hw = measure(l.slice(a, z), size, BODY, 500), at = ctx.time(d.highlight_at) + 0.6 + k2++ * 0.45;
          const mark = el("rect", { x: hx - 6, y: y0 + i * size * 1.3 + size * 0.06, height: size * 1.12, width: 0, fill: "#f6c9bd" }, k);
          ctx.on((t) => mark.setAttribute("width", ((hw + 12) * smooth((t - at) / 0.45)).toFixed(1)));
        }
        seen += l.length + 1;
      });
    }
    text(k, x + pad, y0, lines.join("\n"), { size, min: 34, width: width + 2, leading: 1.3 });
    reveal(ctx, k, ctx.start, { dy: 40 });
  },

  archive_image(ctx, g, b, d, assets) {
    const image = ctx.images[assets[0]], clip = `clip-${ctx.id}`;
    // Pictures run to the frame edges; the push-in keeps them alive.
    const f = ctx.frame, box = ctx.tall ? { x: 0, y: b.y, w: f.w, h: b.h } : { x: 0, y: 0, w: f.w, h: f.h };
    el("rect", { x: box.x, y: box.y, width: box.w, height: box.h }, el("clipPath", { id: clip }, g));
    const layer = el("g", { "clip-path": `url(#${clip})` }, g);
    const scale = Math.max(box.w / image.w, box.h / image.h), focus = d.focus || [0.5, 0.5];
    const node = el("image", { href: image.src, width: image.w, height: image.h, preserveAspectRatio: "none" }, layer);
    ctx.on((t) => {
      const s = scale * (1.02 + (d.push ?? 0.09) * smooth((t - ctx.start) / (ctx.end - ctx.start)));
      const x = clamp(box.x + box.w / 2 - image.w * s * focus[0], box.x + box.w - image.w * s, box.x), y = clamp(box.y + box.h / 2 - image.h * s * focus[1], box.y + box.h - image.h * s, box.y);
      node.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(5)})`);
    });
    const k = el("g", {}, g), lines = [d.caption, image.credit].filter(Boolean), pad = 24;
    const wide = Math.min(box.w - 2 * f.margin, Math.max(...lines.map((l) => measure(l, 36, BODY, 500))) + pad * 2);
    const high = lines.length * 50 + 28, y = box.y + box.h - high - (ctx.tall ? 24 : 56);
    el("rect", { x: f.margin, y, width: wide, height: high, fill: C.ink, opacity: 0.86 }, k);
    lines.forEach((l, i) => text(k, f.margin + pad, y + 16 + i * 50, l, { size: 36, min: 24, width: wide - 2 * pad, height: 50, fill: i === lines.length - 1 && d.caption ? "#c9d3cd" : "#fff" }));
    reveal(ctx, k, ctx.start + 0.3);
  },
};

// Shared drawing kit: palette, timing, text fitting and the drawing primitives.
const C = {
  film: "#e8ece7", sheet: "#fbfcf8", ink: "#17211e", muted: "#5d6b65", line: "#bcc6bf",
  alert: "#d9381e", blue: "#1f5fa8", steel: "#cfd8d3",
};
const DISPLAY = "Barlow Condensed", BODY = "Barlow";
const tone = (name, fallback = C.ink) => (name === "none" ? "none" : C[name] || fallback);

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (p) => 1 - Math.pow(1 - clamp(p), 3);
const smooth = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };

const NS = "http://www.w3.org/2000/svg";
function el(name, attrs = {}, parent = null) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) if (value !== undefined && value !== null) node.setAttribute(key, value);
  if (parent) parent.appendChild(node);
  return node;
}

const pen = document.createElement("canvas").getContext("2d");
function measure(text, size, family, weight) {
  pen.font = `${weight} ${size}px "${family}"`;
  return pen.measureText(text).width;
}
function wrap(text, width, size, family, weight) {
  const lines = [];
  for (const part of String(text).split("\n")) {
    let line = "";
    for (const word of part.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && measure(next, size, family, weight) > width) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

// Text that wraps, then shrinks until it fits its box. Below `min` it is left too big, so the audit reports it.
function text(parent, x, y, content, o = {}) {
  const { width = 800, height = Infinity, family = BODY, weight = 500, fill = C.ink, anchor = "start", leading = 1.18, min = 26, valign = "top" } = o;
  let size = o.size || 40, lines;
  for (;;) {
    lines = wrap(content, width, size, family, weight);
    const widest = Math.max(...lines.map((l) => measure(l, size, family, weight)));
    if ((widest <= width && lines.length * size * leading <= height) || size <= min) break;
    size -= 1;
  }
  if (family === DISPLAY && lines.length > 1) {
    // Even out headline lines so no single word is left alone.
    let narrow = width;
    while (narrow > width * 0.5 && wrap(content, narrow - 10, size, family, weight).length === lines.length) narrow -= 10;
    lines = wrap(content, narrow, size, family, weight);
  }
  const total = lines.length * size * leading;
  const y0 = valign === "middle" ? y - total / 2 : valign === "bottom" ? y - total : y;
  const node = el("text", { "font-family": family, "font-weight": weight, "font-size": size, fill, "text-anchor": anchor, "data-text": "1" }, parent);
  lines.forEach((l, i) => { el("tspan", { x, y: y0 + size * 0.86 + i * size * leading }, node).textContent = l; });
  node.box = { size, lines: lines.length, height: total, bottom: y0 + total };
  return node;
}

// A group that appears at time `at`, sliding slightly into place.
function reveal(ctx, node, at, o = {}) {
  const { dy = 14, dx = 0, dur = 0.5, until = null } = o;
  const inner = node;
  const holder = el("g");
  inner.parentNode.replaceChild(holder, inner);
  holder.appendChild(inner);
  ctx.on((t) => {
    const p = ease((t - at) / dur) * (until === null ? 1 : 1 - ease((t - until) / dur));
    holder.setAttribute("opacity", p.toFixed(3));
    holder.setAttribute("transform", `translate(${(dx * (1 - p)).toFixed(2)} ${(dy * (1 - p)).toFixed(2)})`);
  });
  return holder;
}

// Draw a line on, as a pen would.
function trace(ctx, node, at, dur = 0.8, dashed = false) {
  const length = node.getTotalLength();
  if (dashed) { ctx.on((t) => node.setAttribute("opacity", ease((t - at) / dur).toFixed(3))); return; }
  node.setAttribute("stroke-dasharray", `${length} ${length}`);
  ctx.on((t) => {
    const p = smooth((t - at) / dur);
    node.setAttribute("stroke-dashoffset", (length * (1 - p)).toFixed(2));
    node.setAttribute("opacity", p > 0 ? 1 : 0);
  });
}

function springPath(x1, y1, x2, y2, turns, width) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const points = [[x1, y1]];
  for (let i = 0; i < turns * 2; i++) {
    const f = (i + 0.5) / (turns * 2), side = i % 2 ? 1 : -1;
    points.push([x1 + dx * f - uy * width * side, y1 + dy * f + ux * width * side]);
  }
  points.push([x2, y2]);
  return "M" + points.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L");
}

// Drawing primitives on a 1000 x 1000 board, used by cutaway and comparison scenes.
// Every item may have `at` (when it appears), `until`, `tone`, `fill`, and `move` [{at, dx, dy, rotate, dur}].
function board(ctx, parent, items) {
  for (const item of items) {
    const at = ctx.time(item.at), outer = el("g", {}, parent), g = el("g", {}, outer);
    const stroke = tone(item.tone), fill = tone(item.fill, "none"), w = item.width || 5;
    const base = { stroke, fill: item.fill ? fill : "none", "stroke-width": w, "stroke-linejoin": "round", "stroke-linecap": "round", "stroke-dasharray": item.dashed ? "14 12" : null };
    let drawn = null;
    if (item.kind === "rect") el("rect", { ...base, x: item.x, y: item.y, width: item.w, height: item.h, rx: item.r || 0 }, g);
    else if (item.kind === "circle") el("circle", { ...base, cx: item.x, cy: item.y, r: item.r }, g);
    else if (item.kind === "path") { drawn = el("path", { ...base, d: item.d }, g); if (item.fill) drawn = null; }
    else if (item.kind === "line") drawn = el("path", { ...base, d: `M${item.x1} ${item.y1}L${item.x2} ${item.y2}` }, g);
    else if (item.kind === "arrow") {
      const a = Math.atan2(item.y2 - item.y1, item.x2 - item.x1), h = item.head || 30, bx = item.x2 - Math.cos(a) * h * 0.8, by = item.y2 - Math.sin(a) * h * 0.8;
      drawn = el("path", { ...base, d: `M${item.x1} ${item.y1}L${bx} ${by}`, "stroke-linecap": "butt" }, g);
      const tip = [0, 2.6, -2.6].map((o) => (o ? [item.x2 + Math.cos(a + o) * h, item.y2 + Math.sin(a + o) * h] : [item.x2, item.y2]));
      const head = el("path", { d: "M" + tip.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L") + "Z", fill: stroke }, g);
      ctx.on((t) => head.setAttribute("opacity", t > at + 0.35 ? 1 : 0));
    } else if (item.kind === "spring") {
      const node = el("path", base, g);
      ctx.on((t) => {
        let end = 0;
        for (const s of item.squeeze || []) end += (s.dy || 0) * smooth((t - ctx.time(s.at)) / (s.dur || 0.8));
        node.setAttribute("d", springPath(item.x1, item.y1, item.x2, item.y2 + end, item.turns || 6, item.coil || 26));
      });
    } else if (item.kind === "label") {
      const size = (item.size || 46) * ctx.labelScale;
      text(g, item.x, item.y, item.text, { size, min: size, width: item.w || 600, anchor: item.anchor || "middle", valign: "middle", fill: stroke, weight: 700, family: item.display ? DISPLAY : BODY });
      if (item.tx !== undefined) {
        el("path", { d: `M${item.lx ?? item.x} ${item.ly ?? item.y + size * 0.7}L${item.tx} ${item.ty}`, stroke, "stroke-width": 3 }, g);
        el("circle", { cx: item.tx, cy: item.ty, r: 7, fill: stroke }, g);
      }
    } else throw new Error(`unknown drawing kind: ${item.kind}`);

    if (drawn && item.at) trace(ctx, drawn, at, item.dur || 0.7, item.dashed);
    if (item.at || item.until) {
      const until = item.until ? ctx.time(item.until) : null;
      ctx.on((t) => outer.setAttribute("opacity", ((item.at ? ease((t - at) / 0.4) : 1) * (until === null ? 1 : 1 - ease((t - until) / 0.4))).toFixed(3)));
    }
    if (item.move) {
      const box = item.pivot || [item.x || 0, item.y || 0];
      ctx.on((t) => {
        let dx = 0, dy = 0, r = 0;
        for (const m of item.move) { const p = smooth((t - ctx.time(m.at)) / (m.dur || 0.8)); dx += (m.dx || 0) * p; dy += (m.dy || 0) * p; r += (m.rotate || 0) * p; }
        g.setAttribute("transform", `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${r.toFixed(3)} ${box[0]} ${box[1]})`);
      });
    }
  }
}

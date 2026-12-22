// window.load(show) builds every scene; window.seek(t) draws the frame at time t; window.audit() reports text problems.
let show, scenes = [], svg, captionLayer;

const SAFE = { wide: { w: 1920, h: 1080, margin: 96 }, tall: { w: 1080, h: 1920, margin: 64 } };

function build(scene, index) {
  const tall = show.format === "tall", f = SAFE[show.format], listeners = [];
  const root = el("g", { display: "none" }, svg);
  const ctx = {
    id: index, tall, frame: f, start: scene.start, end: scene.end, labelScale: 1,
    images: show.images, atlas: show.atlas, on: (fn) => listeners.push(fn),
    time: (ref) => {
      if (ref === undefined || ref === null) return scene.start;
      if (typeof ref === "number") return scene.start + ref;
      const [id, word] = ref.split(":"), cue = show.cues[id];
      if (!cue) throw new Error(`scene ${scene.id}: unknown cue ${ref}`);
      if (!word) return cue.start;
      const bare = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, ""), hit = cue.words.find((w) => bare(w.word) === bare(word));
      if (!hit) throw new Error(`scene ${scene.id}: "${word}" is not in line ${id}`);
      return hit.start;
    },
  };
  // Size of a group before it is placed. Hidden groups have no size, so show it while measuring.
  ctx.extent = (g) => { listeners.forEach((fn) => fn(scene.end)); root.setAttribute("display", "inline"); const box = g.getBBox(); root.setAttribute("display", "none"); return box; };
  el("rect", { width: f.w, height: f.h, fill: C.film }, root);
  const full = scene.type === "archive_image" && !tall, d = tall ? { ...scene.data, ...scene.data.tall } : scene.data;
  // Tall frames leave the top and bottom clear for the YouTube Shorts controls.
  const box = tall ? { x: f.margin, y: 410, w: f.w - 2 * f.margin, h: 900 } : { x: f.margin, y: 210, w: f.w - 2 * f.margin, h: 740 };
  if (!d.heading && !tall) { box.y = 96; box.h = 854; }
  const drift = el("g", {}, root), content = el("g", {}, drift);
  TYPES[scene.type](ctx, content, box, d, scene.asset_ids);
  if (!full) {
    const s0 = 0.985, s1 = 1.0;
    listeners.push((t) => {
      const s = s0 + (s1 - s0) * clamp((t - scene.start) / (scene.end - scene.start));
      drift.setAttribute("transform", `translate(${((f.w / 2) * (1 - s)).toFixed(3)} ${((f.h / 2) * (1 - s)).toFixed(3)}) scale(${s.toFixed(6)})`);
    });
  }
  const head = tall ? show.title : d.heading;
  if (head && !full) {
    const node = text(root, f.margin, tall ? 180 : 78, head, { size: tall ? 92 : 76, min: 48, width: f.w - 2 * f.margin, height: tall ? 190 : 96, family: DISPLAY, weight: 600, leading: 1.0 });
    if (!tall) reveal(ctx, node, scene.start);
  }
  if (d.source && !tall) text(root, f.margin, 1004, `Source: ${d.source}`, { size: 30, min: 24, width: f.w - 2 * f.margin, height: 40, fill: C.muted });
  return { ...scene, root, draw: (t) => listeners.forEach((fn) => fn(t)) };
}

window.load = async (data) => {
  show = data;
  const f = SAFE[show.format];
  await Promise.all(['600 40px "Barlow Condensed"', '500 40px "Barlow"', '700 40px "Barlow"'].map((font) => document.fonts.load(font)));
  svg = el("svg", { width: f.w, height: f.h, viewBox: `0 0 ${f.w} ${f.h}` }, document.body);
  await Promise.all(Object.values(show.images).map(async (image) => { const i = new Image(); i.src = image.src; await i.decode(); image.w = i.naturalWidth; image.h = i.naturalHeight; }));
  scenes = show.scenes.map(build);
  captionLayer = el("g", {}, svg);
};

// Shorts carry burned-in captions: a few words at a time, the spoken one highlighted.
let lastCaption = "";
function captions(t) {
  if (show.format !== "tall") return;
  const line = Object.values(show.cues).find((c) => t >= c.start - 0.05 && t < c.end + 0.3);
  let group = [], now = -1;
  if (line) {
    const groups = [];
    for (const w of line.words) {
      const last = groups[groups.length - 1];
      if (!last || last.length >= 4 || /[.,;:?!]$/.test(last[last.length - 1].word)) groups.push([w]); else last.push(w);
    }
    // Do not leave the last word of a phrase on its own.
    for (let i = groups.length - 1; i > 0; i--) if (groups[i].length === 1 && !/[.,;:?!]$/.test(groups[i - 1].at(-1).word)) groups[i - 1].push(...groups.splice(i, 1)[0]);
    group = groups.findLast((g) => t >= g[0].start - 0.05) || groups[0];
    now = group.findLastIndex((w) => t >= w.start - 0.03);
  }
  const key = JSON.stringify([group.map((w) => w.word), now]);
  if (key === lastCaption) return;
  lastCaption = key;
  captionLayer.replaceChildren();
  if (!group.length) return;
  const words = group.map((w) => w.word);
  let size = 84;
  while (measure(words.join(" "), size, BODY, 700) > 880) size--;
  const node = el("text", { x: 540, y: 1440, "text-anchor": "middle", "font-family": BODY, "font-weight": 700, "font-size": size, "data-text": "1" }, captionLayer);
  words.forEach((w, i) => { el("tspan", { fill: i === now ? C.alert : C.ink }, node).textContent = (i ? " " : "") + w; });
}

window.seek = (t) => {
  let current = scenes[0];
  for (const s of scenes) if (t >= s.start) current = s;
  for (const s of scenes) s.root.setAttribute("display", s === current ? "inline" : "none");
  current.draw(t);
  captions(t);
  return current.id;
};

// Text that leaves the frame or covers other visible text.
window.audit = () => {
  const f = SAFE[show.format], problems = [], boxes = [];
  for (const node of svg.querySelectorAll("[data-text]")) {
    let visible = true;
    for (let n = node; n && n !== svg; n = n.parentNode) if (n.getAttribute("display") === "none" || Number(n.getAttribute("opacity") ?? 1) < 0.5) visible = false;
    if (!visible) continue;
    const label = node.textContent.slice(0, 50);
    for (const span of node.querySelectorAll("tspan").length && node.closest("g") !== captionLayer ? node.querySelectorAll("tspan") : [node]) {
      const r = span.getBoundingClientRect(), trim = r.height * 0.2;
      const box = { node, label, left: r.left, right: r.right, y0: r.top + trim, y1: r.bottom - trim };
      if (box.left < 20 || box.right > f.w - 20 || box.y0 < 10 || box.y1 > f.h - 10) problems.push(`off the frame: "${label}"`);
      for (const other of boxes) if (other.node !== node && box.left < other.right - 2 && box.right > other.left + 2 && box.y0 < other.y1 - 2 && box.y1 > other.y0 + 2) problems.push(`overlap: "${label}" and "${other.label}"`);
      boxes.push(box);
    }
  }
  return [...new Set(problems)];
};

// A still for the video's thumbnail: a few big words beside one drawing from the storyboard.
window.thumbnail = async (words, items) => {
  if (!items) return "thumbnail_scene must name a cutaway scene";
  await document.fonts.load('600 40px "Barlow Condensed"');
  await document.fonts.load('700 40px "Barlow"');
  svg = el("svg", { width: 1280, height: 720, viewBox: "0 0 1280 720" }, document.body);
  el("rect", { width: 1280, height: 720, fill: C.alert }, svg);
  el("rect", { x: 640, y: 0, width: 640, height: 720, fill: C.film }, svg);
  const listeners = [];
  const ctx = { labelScale: 1.35, on: (fn) => listeners.push(fn), time: () => 0 };
  board(ctx, el("g", { transform: "translate(640 40) scale(0.64)" }, svg), items);
  listeners.forEach((fn) => fn(1e6));
  text(svg, 48, 360, words, { size: 190, min: 90, width: 560, height: 640, family: DISPLAY, weight: 600, leading: 0.94, valign: "middle", fill: "#fff" });
  return "";
};

// node scenes/render.mjs <show.json> audit <stills folder>
// node scenes/render.mjs <show.json> video <out.mp4> [workers]
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { availableParallelism } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const here = dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const [file, mode, out, workersArg] = process.argv.slice(2);
const show = JSON.parse(readFileSync(file, "utf8")), FPS = 30;
show.atlas = { us: require("us-atlas/states-10m.json"), world: require("world-atlas/countries-50m.json") };
for (const image of Object.values(show.images)) image.src = pathToFileURL(resolve(image.path)).href;

const executablePath = process.env.CHROMIUM_PATH || undefined;
const [width, height] = show.format === "tall" ? [1080, 1920] : [1920, 1080];

async function open() {
  const browser = await chromium.launch({ executablePath, args: ["--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => console.error("page:", e.message));
  await page.goto(pathToFileURL(join(here, "player.html")).href);
  await page.evaluate((data) => window.load(data), show);
  return { browser, page };
}

if (mode === "audit") {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const { browser, page } = await open(), problems = [];
  for (const scene of show.scenes) {
    const span = scene.end - scene.start;
    for (const f of [0.35, 0.7, 0.985]) {
      const id = await page.evaluate((t) => window.seek(t), scene.start + span * f);
      for (const p of await page.evaluate(() => window.audit())) problems.push(`${id}: ${p}`);
    }
    await page.screenshot({ path: join(out, `${scene.id}.jpg`), type: "jpeg", quality: 82 });
  }
  await browser.close();
  const unique = [...new Set(problems)];
  writeFileSync(join(out, "audit.json"), JSON.stringify(unique, null, 1));
  unique.forEach((p) => console.error(p));
  process.exit(unique.length ? 1 : 0);
}

const frames = Math.round(show.duration * FPS), workers = Math.min(Number(workersArg) || availableParallelism(), frames);
const parts = join(dirname(resolve(out)), `.parts-${basename(out)}`);
mkdirSync(parts, { recursive: true });
async function chunk(i) {
  const from = Math.floor((frames * i) / workers), to = Math.floor((frames * (i + 1)) / workers), path = join(parts, `${i}.mp4`);
  const { browser, page } = await open(), cdp = await page.context().newCDPSession(page);
  const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-threads", "1", path], { stdio: ["pipe", "inherit", "inherit"] });
  for (let n = from; n < to; n++) {
    await page.evaluate((t) => window.seek(t), n / FPS);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 92, optimizeForSpeed: true });
    if (!ff.stdin.write(Buffer.from(data, "base64"))) await once(ff.stdin, "drain");
  }
  ff.stdin.end();
  const [code] = await once(ff, "close");
  await browser.close();
  if (code) throw new Error(`ffmpeg failed on part ${i}`);
  return path;
}
const paths = await Promise.all(Array.from({ length: workers }, (_, i) => chunk(i)));
writeFileSync(join(parts, "list.txt"), paths.map((p) => `file '${p}'`).join("\n"));
const join_ = spawn("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", join(parts, "list.txt"), "-c", "copy", out], { stdio: "inherit" });
const [code] = await once(join_, "close");
rmSync(parts, { recursive: true });
process.exit(code);

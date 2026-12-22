// node scenes/thumbnail.mjs <episode folder> <out folder>
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const [episode, out] = process.argv.slice(2), here = dirname(fileURLToPath(import.meta.url));
const read = (name) => JSON.parse(readFileSync(join(episode, `${name}.json`), "utf8"));
const meta = read("metadata"), scene = read("storyboard").scenes.find((s) => s.id === meta.thumbnail_scene);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--allow-file-access-from-files"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(pathToFileURL(join(here, "player.html")).href);
const problem = await page.evaluate(([words, items]) => window.thumbnail(words, items), [meta.thumbnail_text, scene?.data.items]);
if (problem) { console.error(problem); process.exit(1); }
await page.screenshot({ path: join(out, "thumbnail.jpg"), type: "jpeg", quality: 92 });
await browser.close();

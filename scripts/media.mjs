// Turns the Blender renders into the light files the site ships. Rerun after a render: npm run media
import sharp from "sharp"; import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
const out = "public/media"; for (const d of ["l", "s"]) mkdirSync(`${out}/line/${d}`, { recursive: true });
const stale = (a, b) => !existsSync(b) || statSync(b).mtimeMs < statSync(a).mtimeMs;
const one = async (a, b, f) => { if (existsSync(a) && stale(a, b)) await f(sharp(a)).toFile(b); };
await one("blender/top.png", `${out}/top.webp`, (s) => s.webp({ quality: 86, alphaQuality: 92 }));
await one("blender/topnormal.png", `${out}/topnormal.webp`, (s) => s.webp({ quality: 90, alphaQuality: 90 }));
await one("blender/order.png", `${out}/order.webp`, (s) => s.webp({ quality: 84 }));
// one face of the sleeve; the other half of label.png repeats it
await one("blender/label.png", `${out}/label.webp`, (s) => s.extract({ left: 0, top: 0, width: 2040, height: 1100 }).resize({ width: 1165, height: 636, fit: "fill" }).webp({ quality: 90 }));
await one("blender/logo.png", `${out}/logo.webp`, (s) => s.resize({ width: 176 }).webp({ quality: 90 }));
const q = readdirSync("blender/strip").filter((f) => /^\d{3}\.png$/.test(f)).sort();
await Promise.all([0, 1, 2, 3].map(async () => { for (let f; (f = q.shift()); ) { const n = f.slice(0, 3);
  await one(`blender/strip/${f}`, `${out}/line/l/${n}.avif`, (s) => s.removeAlpha().avif({ quality: 56, effort: 4 }));
  await one(`blender/strip/${f}`, `${out}/line/s/${n}.avif`, (s) => s.removeAlpha().resize({ width: 520 }).avif({ quality: 48, effort: 4 })); } }));

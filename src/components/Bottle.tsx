"use client";
import { base } from "@/content/site";
import { useCallback, useEffect, useRef } from "react";

// Where the sleeve sits on public/media/order.webp (fractions of the image), from the 3D camera.
const SLEEVE = { cx: 0.5, r: 0.2576, top: 0.4286, h: 0.2455 };
const TW = 2330, TH = 636, HALF = TW / 2, LAP = 40;

const NAVY = "#2c2e74", SKY = "#2b9dd7", OURS = "Eau purifiée ARUWIMI-CLEAN, 0,5 L";
type Label = { logo: HTMLImageElement | null; text?: string };

/** Many logo files carry an empty margin; without it the logo would look lost in its circle. */
function trim(logo: HTMLImageElement) {
  const w = logo.naturalWidth || 400, h = logo.naturalHeight || 300, z = Math.min(1, 160 / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * z)); c.height = Math.max(1, Math.round(h * z));
  const k = c.getContext("2d")!; k.drawImage(logo, 0, 0, c.width, c.height); const d = k.getImageData(0, 0, c.width, c.height).data; let l = c.width, t = c.height, r = -1, b = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 30) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  return r < 0 ? { x: 0, y: 0, w, h } : { x: (l / c.width) * w, y: (t / c.height) * h, w: ((r + 1 - l) / c.width) * w, h: ((b + 1 - t) / c.height) * h };
}
/** The client's logo in a round seal, whatever its shape: nothing is cut off, except photos, which fill the circle. */
function seal(k: CanvasRenderingContext2D, logo: HTMLImageElement, cx: number, cy: number, R: number) {
  const { x: ox, y: oy, w, h } = trim(logo), n = 24, p = document.createElement("canvas"); p.width = p.height = n; const pk = p.getContext("2d")!; pk.drawImage(logo, ox, oy, w, h, 0, 0, n, n);
  const at = (x: number, y: number) => pk.getImageData(x, y, 1, 1).data, m = n / 2, sides = [at(m, 1), at(m, n - 2), at(1, m), at(n - 2, m)], corners = [at(0, 0), at(n - 1, 0), at(0, n - 1), at(n - 1, n - 1)];
  const solid = (a: Uint8ClampedArray[]) => a.every((c) => c[3] > 240), same = (a: Uint8ClampedArray[]) => a.every((c) => [0, 1, 2].every((i) => Math.abs(c[i] - a[0][i]) < 40));
  const plain = solid(sides) && same(sides), cut = corners.every((c) => c[3] < 40), photo = solid(corners) && solid(sides) && !same([...sides, ...corners]), round = cut && solid(sides) && Math.abs(w / h - 1) < 0.06;
  const z = photo ? (2 * R) / Math.min(w, h) : round ? (2 * R) / Math.max(w, h) : (1.92 * R) / Math.hypot(w, h);
  k.save(); k.beginPath(); k.arc(cx, cy, R, 0, 7); k.clip(); k.fillStyle = plain ? `rgb(${sides[0][0]},${sides[0][1]},${sides[0][2]})` : "#fff"; k.fillRect(cx - R, cy - R, 2 * R, 2 * R); k.drawImage(logo, ox, oy, w, h, cx - (w * z) / 2, cy - (h * z) / 2, w * z, h * z); k.restore();
  k.lineWidth = 9; k.strokeStyle = NAVY; k.beginPath(); k.arc(cx, cy, R + 12, 0, 7); k.stroke();
}
/** The unrolled sleeve: our design on one face; on the other the client's seal and text, or our design again. */
function unroll(brand: HTMLImageElement, { logo, text }: Label) {
  const d = document.createElement("canvas"); d.width = TW + LAP; d.height = TH; const k = d.getContext("2d")!;
  k.fillStyle = "#fff"; k.fillRect(0, 0, TW, TH); k.drawImage(brand, 0, 0, HALF, TH);
  if (logo) {
    const cx = HALF * 1.5, line = (t: string, y: number, size: number, face: string, color: string) => { k.font = `${face.replace("{s}", String(size))}`; const s = Math.min(size, (size * 690) / k.measureText(t).width); k.font = face.replace("{s}", String(s)); k.fillStyle = color; k.fillText(t, cx, y); };
    seal(k, logo, cx, text ? 212 : 246, text ? 172 : 204); k.textAlign = "center"; k.textBaseline = "alphabetic";
    if (text) line(text, 494, 92, "850 {s}px Anybody, sans-serif", NAVY);
    line(OURS, 568, 47, "700 {s}px Hanken, sans-serif", text ? "#1f76a8" : NAVY);
    k.fillStyle = SKY; k.fillRect(HALF, 0, HALF, TH * 0.0236); k.fillStyle = NAVY; k.fillRect(HALF, TH * 0.9564, HALF, TH);
  } else k.drawImage(brand, HALF, 0, HALF, TH);
  k.drawImage(d, 0, 0, LAP, TH, TW, 0, LAP, TH); return d;
}
/** Wraps the sleeve around the bottle, column by column; `rot` 0 shows our face, PI the other one. */
function wrap(cv: HTMLCanvasElement, tex: HTMLCanvasElement, rot: number) {
  const W = cv.width, H = cv.height, x = cv.getContext("2d")!, r = SLEEVE.r * W, c = SLEEVE.cx * W, y = SLEEVE.top * H, h = SLEEVE.h * H, X0 = Math.ceil(c - r), X1 = Math.floor(c + r), at = (p: number) => Math.asin(Math.max(-1, Math.min(1, (p - c) / r)));
  x.clearRect(0, 0, W, H);
  for (let p = X0; p < X1; p++) { const a = at(p + 0.5), u = (((a + rot) / (2 * Math.PI) + 0.25) % 1 + 1) % 1; x.drawImage(tex, u * TW, 0, Math.min(LAP, Math.max(1, ((at(p + 1.5) - a) / (2 * Math.PI)) * TW)), TH, p, y, 1.4, h); }
  // the sleeve turns away from the light at both edges
  const g = x.createLinearGradient(X0, 0, X1, 0); for (const [s, v] of [[0, 0.34], [0.14, 0.1], [0.4, 0], [0.66, 0.02], [0.88, 0.14], [1, 0.38]]) g.addColorStop(s, `rgba(44,46,116,${v})`);
  x.fillStyle = g; x.fillRect(X0, y, X1 - X0, h);
}

/** A bottle you can spin: drag it, flick it, or use the button. It always comes to rest on a face. */
export function Bottle({ logo, text, spin }: Label & { spin: string }) {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), tex = useRef<HTMLCanvasElement | null>(null), brand = useRef<HTMLImageElement | null>(null);
  const s = useRef({ rot: 0, goal: 0, v: 0, drag: false, raf: 0 }), now = useRef<Label>({ logo }); now.current = { logo, text };
  const draw = useCallback(() => { if (cv.current && tex.current) { wrap(cv.current, tex.current, s.current.rot); cv.current.dataset.on = "1"; } }, []);
  const run = useCallback(() => {
    const m = s.current; if (m.raf) return; if (matchMedia("(prefers-reduced-motion: reduce)").matches && !m.drag) { m.rot = m.goal; draw(); return; }
    let last = performance.now();
    const tick = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!m.drag) { m.v += ((m.goal - m.rot) * 26 - m.v * 8.5) * dt; m.rot += m.v * dt; if (Math.abs(m.goal - m.rot) < 0.002 && Math.abs(m.v) < 0.01) { m.rot = m.goal; m.v = 0; draw(); m.raf = 0; return; } }
      draw(); m.raf = requestAnimationFrame(tick); };
    m.raf = requestAnimationFrame(tick);
  }, [draw]);
  const turn = useCallback((by: number) => { s.current.goal += by * Math.PI; run(); }, [run]);
  useEffect(() => {
    const i = new Image(); const paint = () => { if (brand.current) { tex.current = unroll(brand.current, now.current); draw(); } };
    i.onload = () => { brand.current = i; paint(); }; i.src = `${base}/media/label.webp`; Promise.all(["850 40px Anybody", "700 40px Hanken"].map((f) => document.fonts.load(f))).then(paint, () => {});
    // one full turn when it first comes into view, to show that it turns
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); turn(2); } }, { threshold: 0.6 }); io.observe(box.current!);
    const m = s.current; return () => { io.disconnect(); cancelAnimationFrame(m.raf); m.raf = 0; };
  }, [draw, turn]);
  // a new logo, or words being typed under it: show that face
  useEffect(() => { if (brand.current) tex.current = unroll(brand.current, { logo, text }); const m = s.current, face = Math.round(m.goal / Math.PI); if (logo && face % 2 === 0) turn(1); else draw(); }, [logo, text, turn, draw]);
  const drag = (e: React.PointerEvent) => {
    const el = e.currentTarget as HTMLElement, m = s.current, r = el.clientWidth * SLEEVE.r; let x = e.clientX, t = e.timeStamp; if (e.button) return;
    el.setPointerCapture(e.pointerId); m.drag = true; m.v = 0; run();
    const move = (n: PointerEvent) => { const d = -(n.clientX - x) / r; m.v = d / Math.max(0.008, (n.timeStamp - t) / 1000); m.rot += d; x = n.clientX; t = n.timeStamp; };
    const up = () => { m.drag = false; m.v = Math.max(-14, Math.min(14, m.v)); m.goal = Math.round((m.rot + m.v * 0.22) / Math.PI) * Math.PI; run(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  };
  return (
    <div className="bottle" ref={box}>
      <div className="bottle-turn" onPointerDown={drag}><img src={`${base}/media/order.webp`} width={720} height={1296} alt="" draggable={false} loading="lazy" /><canvas ref={cv} width={720} height={1296} aria-hidden="true" /></div>
      <button type="button" className="link" onClick={() => turn(1)}>{spin}</button>
    </div>
  );
}

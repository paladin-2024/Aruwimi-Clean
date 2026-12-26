"use client";
import { useCallback, useEffect, useRef } from "react";

// Where the sleeve sits on public/media/order.webp (fractions of the image), from the 3D camera.
const SLEEVE = { cx: 0.5, r: 0.2576, top: 0.4286, h: 0.2455 };
const TW = 2330, TH = 636, HALF = TW / 2, LAP = 40;

/** The unrolled sleeve: our design on one face, the client's logo (or our design again) on the other. */
function unroll(brand: HTMLImageElement, logo: HTMLImageElement | null) {
  const d = document.createElement("canvas"); d.width = TW + LAP; d.height = TH; const k = d.getContext("2d")!;
  k.fillStyle = "#fff"; k.fillRect(0, 0, TW, TH); k.drawImage(brand, 0, 0, HALF, TH);
  if (logo) { const lw = logo.naturalWidth || 400, lh = logo.naturalHeight || 300, s = Math.min((HALF * 0.6) / lw, (TH * 0.7) / lh); k.drawImage(logo, HALF * 1.5 - (lw * s) / 2, TH * 0.49 - (lh * s) / 2, lw * s, lh * s);
    k.fillStyle = "#2b9dd7"; k.fillRect(HALF, 0, HALF, TH * 0.0236); k.fillStyle = "#2c2e74"; k.fillRect(HALF, TH * 0.9564, HALF, TH); }
  else k.drawImage(brand, HALF, 0, HALF, TH);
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
export function Bottle({ logo, spin }: { logo: HTMLImageElement | null; spin: string }) {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), tex = useRef<HTMLCanvasElement | null>(null), brand = useRef<HTMLImageElement | null>(null);
  const s = useRef({ rot: 0, goal: 0, v: 0, drag: false, raf: 0 }), logoNow = useRef(logo); logoNow.current = logo;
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
    const i = new Image(); i.onload = () => { brand.current = i; tex.current = unroll(i, logoNow.current); draw(); }; i.src = "/media/label.webp";
    // one full turn when it first comes into view, to show that it turns
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); turn(logoNow.current ? 3 : 2); } }, { threshold: 0.6 }); io.observe(box.current!);
    const m = s.current; return () => { io.disconnect(); cancelAnimationFrame(m.raf); m.raf = 0; };
  }, [draw, turn]);
  useEffect(() => { if (!brand.current) return; tex.current = unroll(brand.current, logo); const m = s.current, face = Math.round(m.goal / Math.PI); if (logo && face % 2 === 0) turn(1); else draw(); }, [logo, turn, draw]);
  const drag = (e: React.PointerEvent) => {
    const el = e.currentTarget as HTMLElement, m = s.current, r = el.clientWidth * SLEEVE.r; let x = e.clientX, t = e.timeStamp; if (e.button) return;
    el.setPointerCapture(e.pointerId); m.drag = true; m.v = 0; run();
    const move = (n: PointerEvent) => { const d = -(n.clientX - x) / r; m.v = d / Math.max(0.008, (n.timeStamp - t) / 1000); m.rot += d; x = n.clientX; t = n.timeStamp; };
    const up = () => { m.drag = false; m.v = Math.max(-14, Math.min(14, m.v)); m.goal = Math.round((m.rot + m.v * 0.22) / Math.PI) * Math.PI; run(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  };
  return (
    <div className="bottle" ref={box}>
      <div className="bottle-turn" onPointerDown={drag}><img src="/media/order.webp" width={720} height={1296} alt="" draggable={false} loading="lazy" /><canvas ref={cv} width={720} height={1296} aria-hidden="true" /></div>
      <button type="button" className="link" onClick={() => turn(1)}>{spin}</button>
    </div>
  );
}

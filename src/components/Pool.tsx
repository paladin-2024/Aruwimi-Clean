"use client";
import { useEffect, useRef } from "react";

export type Block = { w: number; h: number; d: string[] };
export type Lettering = { wide: Block; tall: Block };
type Handle = { murk: number; uv: number; drop: (x: number, y: number, r?: number, s?: number) => void };
type Props = { scene: "hero" | "water" | "merci" | "footer"; lettering: Lettering; className?: string; onReady?: (w: Handle) => void };

const SKY = "#2b9dd7", NAVY = "#2c2e74", YELLOW = "#fff200";

function painter(scene: Props["scene"], l: Lettering, c: HTMLCanvasElement) {
  return (x: CanvasRenderingContext2D, w: number, h: number) => {
    const nav = (68 / Math.max(1, c.clientHeight)) * h; // the bar floats over the water, the words stay clear of it
    const wide = w / h > 1, b = wide ? l.wide : l.tall;
    x.fillStyle = scene === "footer" ? NAVY : SKY; x.fillRect(0, 0, w, h);
    const put = (left: number, top: number, s: number, fill: string) => { x.save(); x.translate(left, top); x.scale(s, s); x.fillStyle = fill; for (const d of b.d) x.fill(new Path2D(d)); x.restore(); };
    if (scene === "hero") {
      x.fillStyle = YELLOW; x.beginPath(); if (wide) x.arc(w * 0.985, h * 0.03, h * 0.31, 0, 7); else x.arc(w * 0.99, h * 0.995, w * 0.4, 0, 7); x.fill();
      const s = wide ? Math.min((w * 0.62) / b.w, ((h - nav) * 0.8) / b.h) : Math.min((w * 0.9) / b.w, ((h - nav) * 0.52) / b.h);
      put(w * (wide ? 0.045 : 0.05), wide ? nav + (h - nav - b.h * s) / 2 : nav + h * 0.02, s, "#fff");
    } else if (scene === "merci") {
      const s = wide ? Math.min((w * 0.3) / b.w, (h * 0.6) / b.h) : (w * 0.86) / b.w; put(wide ? w * 0.045 : w * 0.07, wide ? (h - b.h * s) / 2 : h * 0.05, s, "#fff");
    } else if (scene === "water") {
      const s = Math.min((w * (wide ? 0.57 : 0.88)) / b.w, (h * (wide ? 0.72 : 0.5)) / b.h);
      put(wide ? w * 0.045 : w * 0.06, wide ? nav + (h - nav - b.h * s) * 0.38 : nav + h * 0.05, s, "#fff");
    } else {
      const s = Math.min((w * 0.91) / b.w, (h * 0.8) / b.h); put((w - b.w * s) / 2, (h - b.h * s) / 2, s, "#fff");
      x.fillStyle = YELLOW; x.beginPath(); x.arc(w * 0.955, h * (wide ? 0.2 : 0.09), Math.min(w, h) * 0.045, 0, 7); x.fill();
    }
  };
}
const heroPose = (w: number, h: number, t: number) => {
  const sway = Math.sin(t * 0.55) * 0.022;
  return w > h ? { x: 0.79 + Math.sin(t * 0.31) * 0.004, y: 0.58 + Math.cos(t * 0.43) * 0.006, angle: -0.36 + sway, height: 0.87 }
    : { x: 0.5 + Math.sin(t * 0.31) * 0.008, y: 0.795 + Math.cos(t * 0.43) * 0.004, angle: -1.18 + sway, height: Math.min(0.62, (w / h) * 0.98) };
};

export function Pool({ scene, lettering, className, onReady }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; let w: any, dead = false; const off: (() => void)[] = [];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const boot = async () => {
      const { Water } = await import("@/water/engine");
      if (dead) return;
      try {
        w = new Water(c, { paintFloor: painter(scene, lettering, c), murk: scene === "water" ? 1 : 0, swell: 0.17, maxPixels: innerWidth < 800 ? 7e5 : 1.6e6,
          bottle: scene === "hero" ? { beauty: "/media/top.webp", normal: "/media/topnormal.webp", pose: heroPose } : undefined });
        await w.loadBottle();
      } catch { return; } // the still image under the canvas stays
      if (dead) return;
      for (let i = 0; i < 40; i++) w.frame(1 / 60);
      c.dataset.live = "1"; onReady?.(w);
      const ro = new ResizeObserver(() => { w.resize(); if (!w.running) w.frame(0.016); }); ro.observe(c); off.push(() => ro.disconnect());
      if (reduced) return;
      const io = new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? w.start() : w.stop()), { rootMargin: "80px" }); io.observe(c); off.push(() => io.disconnect());
      const vis = () => { if (document.hidden) w.stop(); else { const r = c.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) w.start(); } };
      document.addEventListener("visibilitychange", vis); off.push(() => document.removeEventListener("visibilitychange", vis));
      let lx = 0, ly = 0; const at = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] as const; };
      const move = (e: PointerEvent) => { const [x, y] = at(e); if (Math.hypot(x - lx, y - ly) > 0.018) { lx = x; ly = y; w.drop(x, y, 0.026, 0.022); } };
      const down = (e: PointerEvent) => { const [x, y] = at(e); w.drop(x, y, 0.04, 0.13); };
      c.addEventListener("pointermove", move); c.addEventListener("pointerdown", down);
      const rain = setInterval(() => { if (w.running) w.drop(0.08 + Math.random() * 0.84, 0.1 + Math.random() * 0.8, 0.022, 0.05); }, 2600); off.push(() => clearInterval(rain));
    };
    const end = () => { dead = true; w?.stop(); off.forEach((f) => f()); };
    // A phone short of memory can take the graphics context back: hide the canvas, or Chrome draws a broken-image icon in it
    const lost = () => { end(); delete c.dataset.live; }; c.addEventListener("webglcontextlost", lost);
    if (scene === "hero") boot();
    else { const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); boot(); } }, { rootMargin: "900px" }); near.observe(c); off.push(() => near.disconnect()); }
    return () => { end(); c.removeEventListener("webglcontextlost", lost); };
  }, [scene, lettering, onReady]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}

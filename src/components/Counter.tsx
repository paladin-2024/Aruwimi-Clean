"use client";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import type { Content } from "@/content/types";
/** Bottles the line could have filled since the page opened. The figure stretches on the font's width axis to keep filling its wall. */
export function Counter({ c }: { c: Content }) {
  const [n, setN] = useState(0); const el = useRef<HTMLSpanElement>(null);
  useEffect(() => { const t0 = performance.timeOrigin; const tick = () => setN(Math.floor(((Date.now() - t0) / 3.6e6) * site.bottlesPerHour)); tick(); const id = setInterval(tick, 400); return () => clearInterval(id); }, []);
  const digits = String(n).length;
  useEffect(() => {
    const fit = () => { const e = el.current; if (!e) return; const W = e.parentElement!.clientWidth, H = Math.min(innerHeight * 0.4, W * 0.42); e.style.fontSize = `${H / 0.72}px`; e.style.transform = "none"; let a = 50, b = 150; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; e.style.fontStretch = `${m}%`; if (e.scrollWidth < W) a = m; else b = m; } e.style.fontStretch = `${a}%`; };
    document.fonts.ready.then(fit); addEventListener("resize", fit); return () => removeEventListener("resize", fit);
  }, [digits]);
  return (
    <section className="count" data-nav="#fff">
      <p className="count-lead">{c.count.before}</p>
      <div className="count-wall"><span ref={el} className="count-n">{new Intl.NumberFormat("fr").format(n)}</span></div>
      <p className="count-unit">{c.count.unit[n > 1 ? 1 : 0]}</p>
      <p className="count-after">{c.count.after}</p>
    </section>
  );
}

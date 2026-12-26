"use client";
import { useEffect, useRef, useState } from "react";
import type { Content } from "@/content/types";
const NAVY = "#2c2e74";
/** The bar has no colour of its own: it takes the colour of whatever is under it, and lets the edge between two sections run through it. */
export function Nav({ c }: { c: Content }) {
  const [open, setOpen] = useState(false), bar = useRef<HTMLElement>(null); const n = c.nav;
  const links = [["#usine", n.plant], ["#ou", n.where], ["#qui", n.who], ["#questions", n.faq]];
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); document.documentElement.classList.toggle("menu-open", open); return () => removeEventListener("keydown", k); }, [open]);
  useEffect(() => {
    const el = bar.current!, parts = [...document.querySelectorAll<HTMLElement>("[data-nav]")]; let raf = 0;
    const paint = () => { raf = 0; const h = el.offsetHeight, stops: string[] = []; let mid = "";
      for (const p of parts) { const r = p.getBoundingClientRect(); if (r.bottom <= 0 || r.top >= h) continue; const v = p.dataset.nav!, col = v.startsWith("#") ? v : "transparent"; if (r.top <= h / 2 && r.bottom > h / 2) mid = v; stops.push(`${col} ${Math.max(0, r.top)}px`, `${col} ${Math.min(h, r.bottom)}px`); }
      el.style.background = stops.length ? `linear-gradient(${stops.join()})` : ""; el.dataset.tone = mid === NAVY || mid === "deep" ? "dark" : "light"; el.toggleAttribute("data-deep", mid === "deep"); };
    const ask = () => { raf ||= requestAnimationFrame(paint); };
    paint(); addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); return () => { cancelAnimationFrame(raf); removeEventListener("scroll", ask); removeEventListener("resize", ask); };
  }, []);
  return (
    <header className="nav" ref={bar} data-open={open || undefined}>
      <a className="brand" href="/"><img src="/media/logo.webp" width={44} height={30} alt="" /><span>Aruwimi-Clean</span></a>
      <nav aria-label={n.menu} data-open={open || undefined}>{links.map(([h, t]) => <a key={h} href={h} onClick={() => setOpen(false)}>{t}</a>)}</nav>
      <a className="btn btn-nav" href="#commander">{n.order}</a>
      <button type="button" className="burger" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? n.close : n.menu}</button>
    </header>
  );
}

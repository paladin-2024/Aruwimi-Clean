"use client";
import { base } from "@/content/site";
import { useEffect, useRef, useState } from "react";
import type { Content } from "@/content/types";
const NAVY = "#2c2e74", FADE = 24; // px the colour under the bar takes to dissolve, same as .nav-under
/**
 * The bar has no colour of its own. Under it: the colour of each section, dissolving downwards, so what scrolls by melts away.
 * On it: the same words twice, navy and white. Each copy only shows over the sections it is readable on, so the ink changes exactly at the edge.
 */
export function Nav({ c }: { c: Content }) {
  const [open, setOpen] = useState(false), under = useRef<HTMLDivElement>(null), navy = useRef<HTMLDivElement>(null), white = useRef<HTMLDivElement>(null); const n = c.nav;
  const links = [["#usine", n.plant], ["#ou", n.where], ["#qui", n.who], ["#questions", n.faq]];
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); document.documentElement.classList.toggle("menu-open", open); return () => removeEventListener("keydown", k); }, [open]);
  useEffect(() => {
    const parts = [...document.querySelectorAll<HTMLElement>("[data-nav]")]; let raf = 0;
    const paint = () => {
      raf = 0; const h = navy.current!.offsetHeight + FADE, fill: string[] = [], onLight: string[] = [], onDark: string[] = [];
      for (const p of parts) {
        const r = p.getBoundingClientRect(); if (r.bottom <= 0 || r.top >= h) continue;
        const v = p.dataset.nav!, dark = v === NAVY || v === "deep", at = `${Math.max(0, r.top)}px ${Math.min(h, r.bottom)}px`;
        fill.push(`${v.startsWith("#") ? v : "transparent"} ${at}`); onLight.push(`${dark ? "transparent" : "#000"} ${at}`); onDark.push(`${dark ? "#000" : "transparent"} ${at}`);
      }
      const ramp = (s: string[]) => (s.length ? `linear-gradient(${[...s, s[s.length - 1].replace(/ [\d.]+px [\d.]+px$/, " 0")].join()})` : "none");
      under.current!.style.backgroundImage = ramp(fill); navy.current!.style.setProperty("--ink", ramp(onLight)); white.current!.style.setProperty("--ink", ramp(onDark));
    };
    const ask = () => { raf ||= requestAnimationFrame(paint); };
    const seen = new MutationObserver(ask); parts.forEach((p) => seen.observe(p, { attributeFilter: ["data-nav"] })); // the treatment clears while pinned
    paint(); addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
    return () => { cancelAnimationFrame(raf); seen.disconnect(); removeEventListener("scroll", ask); removeEventListener("resize", ask); };
  }, []);
  const words = <>
    <a className="brand" href={`${base}/`}><img src={`${base}/media/logo.webp`} width={44} height={30} alt="" /><span>Aruwimi-Clean</span></a>
    <nav aria-label={n.menu} data-open={open || undefined}>{links.map(([h, t]) => <a key={h} href={h} onClick={() => setOpen(false)}>{t}</a>)}</nav>
    <a className="btn btn-nav" href="#commander">{n.order}</a>
    <button type="button" className="burger" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? n.close : n.menu}</button>
  </>;
  return (
    <header className="nav" data-open={open || undefined}>
      <div className="nav-under" ref={under} />
      <div className="nav-ink" ref={navy}>{words}</div>
      <div className="nav-ink nav-white" ref={white} aria-hidden inert>{words}</div>
    </header>
  );
}

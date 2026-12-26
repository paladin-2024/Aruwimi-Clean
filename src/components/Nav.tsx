"use client";
import { useEffect, useState } from "react";
import type { Content } from "@/content/types";
export function Nav({ c }: { c: Content }) {
  const [open, setOpen] = useState(false); const n = c.nav; const home = c.lang === "fr" ? "/" : "/en/";
  const links = [["#usine", n.plant], ["#ou", n.where], ["#qui", n.who], ["#questions", n.faq]];
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); document.documentElement.classList.toggle("menu-open", open); return () => removeEventListener("keydown", k); }, [open]);
  return (
    <header className="nav">
      <a className="brand" href={home}><img src="/media/logo.webp" width={44} height={30} alt="" /><span>Aruwimi-Clean</span></a>
      <nav aria-label={n.menu} data-open={open || undefined}>{links.map(([h, t]) => <a key={h} href={h} onClick={() => setOpen(false)}>{t}</a>)}<a href={n.otherHref} hrefLang={c.lang === "fr" ? "en" : "fr"} lang={c.lang === "fr" ? "en" : "fr"}>{n.other}</a></nav>
      <a className="btn btn-nav" href="#commander">{n.order}</a>
      <button type="button" className="burger" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? n.close : n.menu}</button>
    </header>
  );
}

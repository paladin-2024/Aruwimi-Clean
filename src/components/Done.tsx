"use client";
import { useEffect, useRef, useState } from "react";
import lettering from "@/content/lettering.json";
import { site } from "@/content/site";
import type { Content } from "@/content/types";
import { ApiError, track, type Placed } from "@/lib/order";
import { Bottle } from "./Bottle";
import { Pool } from "./Pool";

const STEPS = ["DRAFT", "CONFIRMED", "FULFILLED"] as const, EVERY = 10_000;
export type Open = { token: string; name?: string; order?: Placed; logo?: HTMLImageElement | null; text?: string };

/** Confirmation and live status of one order, over the same water as the first screen. */
export function Done({ c, open, onClose }: { c: Content; open: Open; onClose: () => void }) {
  const d = c.done, box = useRef<HTMLDialogElement>(null), [o, setO] = useState(open.order), [state, setState] = useState<"live" | "stale" | "unknown">("live"), [copied, setCopied] = useState(false);
  useEffect(() => { const e = box.current!; if (!e.open) e.showModal(); document.documentElement.classList.add("menu-open"); return () => document.documentElement.classList.remove("menu-open"); }, []);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>, dead = false;
    const ask = async () => { if (!document.hidden) try { const n = await track(open.token); if (dead) return; setO(n); setState("live"); if (n.status === "FULFILLED" || n.status === "CANCELLED") return; }
      catch (e) { if (dead) return; if (e instanceof ApiError && e.status === 400) { setState("unknown"); return; } setState("stale"); }
      if (!dead) id = setTimeout(ask, EVERY); };
    if (open.order) id = setTimeout(ask, EVERY); else ask(); return () => { dead = true; clearTimeout(id); };
  }, [open]);
  const copy = async () => { const u = `${location.origin}${location.pathname}?commande=${open.token}`; try { await navigator.clipboard.writeText(u); } catch { const t = document.createElement("textarea"); t.value = u; box.current!.append(t); t.select(); document.execCommand("copy"); t.remove(); } setCopied(true); setTimeout(() => setCopied(false), 2400); };
  const nf = new Intl.NumberFormat("fr"), at = o ? STEPS.indexOf(o.status as (typeof STEPS)[number]) : -1, step = (k: (typeof STEPS)[number]) => (k === "FULFILLED" && o && !o.commune ? d.pickedUp : d.steps[k]);
  return (
    <dialog ref={box} className="done" aria-labelledby="done-t" onClose={onClose}>
      <Pool scene="merci" lettering={lettering.merci} className="pool" />
      <div className="done-card">
        <div className="done-bottle"><Bottle logo={open.logo ?? null} text={open.text} spin={c.order.spin} /></div>
        <div className="done-text">
          <h2 id="done-t">{open.name ? d.hello.replace("{n}", open.name) : d.again}</h2>
          {state === "unknown" ? <p>{d.unknown}</p> : !o ? <p role="status">{d.loading}</p> : <>
            {open.name && <p>{d.lead}</p>}
            <p className="done-ref"><span>{d.ref}</span><b>{o.reference}</b></p>
            <p className="done-sum">{nf.format(o.packs)} {c.order.packs[o.packs > 1 ? 1 : 0]}, {nf.format(o.bottles)} {c.order.bottles}{o.withLogo && `, ${d.withLogo}`}. {o.commune ? `${d.delivery} ${o.commune}` : d.pickup}.</p>
            {o.status === "CANCELLED" ? <p className="done-now" role="status">{d.cancelled}</p> : <>
              <ol className="done-steps">{STEPS.map((k, i) => <li key={k} data-on={i <= at || undefined} data-now={i === at || undefined} aria-current={i === at ? "step" : undefined}>{step(k).name}</li>)}</ol>
              <p className="done-now" role="status">{step(STEPS[at]).text}</p></>}
            <p className="done-live" data-state={state}>{state === "live" ? d.live : d.stale}</p></>}
          <div className="done-go">{o && <button type="button" className="btn" onClick={copy}>{copied ? d.copied : d.copy}</button>}{(state === "unknown" || o?.status === "CANCELLED") && <a className="btn" href={`tel:${site.phone.replace(/\s/g, "")}`}>{c.footer.call} {site.phone}</a>}
            <button type="button" className="btn btn-line" onClick={() => box.current!.close()}>{d.close}</button></div>
        </div>
      </div>
    </dialog>
  );
}

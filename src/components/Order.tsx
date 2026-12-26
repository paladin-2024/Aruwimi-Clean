"use client";
import { useEffect, useRef, useState } from "react";
import { communes, site } from "@/content/site";
import type { Content } from "@/content/types";
import { modeFor, orderHref, orderMessage, packsAt, posFor } from "@/lib/order";

// Where the sleeve sits on public/media/order.webp (fractions of the image), from the 3D camera.
const SLEEVE = { cx: 0.5, r: 0.2576, top: 0.4286, h: 0.2455 };

/** Wraps a flat design around the sleeve, column by column, then multiplies it onto the blank label. */
function wrap(cv: HTMLCanvasElement, base: HTMLImageElement, logo: HTMLImageElement | null) {
  const W = (cv.width = base.naturalWidth), H = (cv.height = base.naturalHeight), x = cv.getContext("2d")!; x.clearRect(0, 0, W, H); if (!logo) return;
  const r = SLEEVE.r * W, h = SLEEVE.h * H, dw = Math.round(r * Math.PI), d = document.createElement("canvas"); d.width = dw; d.height = Math.round(h); const k = d.getContext("2d")!;
  k.fillStyle = "#fff"; k.fillRect(0, 0, dw, h); const lw = logo.naturalWidth || 400, lh = logo.naturalHeight || 300, s = Math.min((dw * 0.46) / lw, (h * 0.66) / lh); k.drawImage(logo, (dw - lw * s) / 2, (h * 0.93 - lh * s) / 2, lw * s, lh * s);
  k.fillStyle = "#2c2e74"; k.fillRect(0, h * 0.955, dw, h * 0.05); k.fillStyle = "#2b9dd7"; k.fillRect(0, 0, dw, h * 0.025);
  const X0 = Math.ceil(SLEEVE.cx * W - r), X1 = Math.floor(SLEEVE.cx * W + r);
  for (let px = X0; px < X1; px++) { const a = Math.asin(Math.max(-1, Math.min(1, (px + 0.5 - SLEEVE.cx * W) / r))), b = Math.asin(Math.max(-1, Math.min(1, (px + 1.5 - SLEEVE.cx * W) / r))); x.drawImage(d, (a / Math.PI + 0.5) * dw, 0, Math.max(1, ((b - a) / Math.PI) * dw), h, px, SLEEVE.top * H, 1.4, h); }
  // the sleeve turns away from the light at both edges
  const g = x.createLinearGradient(X0, 0, X1, 0); for (const [at, v] of [[0, 0.34], [0.14, 0.1], [0.4, 0], [0.66, 0.02], [0.88, 0.14], [1, 0.38]]) g.addColorStop(at, `rgba(44,46,116,${v})`);
  x.fillStyle = g; x.fillRect(X0, SLEEVE.top * H, X1 - X0, h);
}

export function Order({ c }: { c: Content }) {
  const o = c.order; const [packs, setPacks] = useState(12), [commune, setCommune] = useState(""), [logo, setLogo] = useState<HTMLImageElement | null>(null), [err, setErr] = useState(false), [copied, setCopied] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null), base = useRef<HTMLImageElement>(null), file = useRef<HTMLInputElement>(null);
  const mode = modeFor(packs), bottles = packs * site.bottlesPerPack, nf = new Intl.NumberFormat(c.lang), withLogo = mode === "label" && !!logo;
  useEffect(() => { const pick = (e: Event) => { setCommune((e as CustomEvent<string>).detail); setPacks((p) => Math.max(p, site.deliveryFrom)); }; addEventListener("commune", pick); return () => removeEventListener("commune", pick); }, []);
  useEffect(() => { const b = base.current, k = cv.current; if (!b || !k) return; const run = () => wrap(k, b, withLogo ? logo : null); if (b.complete && b.naturalWidth) run(); else b.addEventListener("load", run, { once: true }); }, [withLogo, logo]);
  const msg = orderMessage(c.lang, { packs, bottles, mode, commune: mode === "pickup" ? "" : commune, logo: withLogo });
  const load = (f?: File) => { if (!f) return; setErr(false); const u = URL.createObjectURL(f), i = new Image(); i.onload = () => setLogo(i); i.onerror = () => setErr(true); i.src = u; };
  const copy = async () => { try { await navigator.clipboard.writeText(msg); } catch { const t = document.createElement("textarea"); t.value = msg; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); } setCopied(true); setTimeout(() => setCopied(false), 2400); };
  return (
    <section id="commander" className="order">
      <div className="order-text"><h2>{o.title}</h2><p>{o.intro}</p></div>
      <div className="order-stage">
        <img ref={base} src="/media/order.webp" width={720} height={1296} alt="" loading="lazy" /><canvas ref={cv} aria-hidden="true" data-on={withLogo || undefined} />
        <img className="order-brand" src="/media/order-label.webp" width={720} height={1296} alt="" loading="lazy" data-off={withLogo || undefined} />
      </div>
      <div className="order-panel">
        <output className="order-n" htmlFor="packs"><b>{nf.format(packs)}</b> <span>{o.packs[packs > 1 ? 1 : 0]}</span></output>
        <div className="order-slide">
          <button type="button" aria-label={o.less} onClick={() => setPacks((p) => Math.max(1, p - 1))}>−</button>
          <div className="range"><input id="packs" type="range" min={0} max={1000} value={posFor(packs)} aria-label={o.slider} aria-valuetext={`${packs} ${o.packs[packs > 1 ? 1 : 0]}`} style={{ "--p": `${posFor(packs) / 10}%` } as React.CSSProperties}
            onChange={(e) => setPacks(packsAt(+e.target.value))} onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 25, PageDown: -25 }[e.key]; if (d) { e.preventDefault(); setPacks((p) => Math.max(1, Math.min(site.maxPacks, p + d))); } }} />
            <i style={{ left: "40%" }}>{site.deliveryFrom}</i><i style={{ left: "75%" }}>{site.labelFrom}</i></div>
          <button type="button" aria-label={o.more} onClick={() => setPacks((p) => Math.min(site.maxPacks, p + 1))}>+</button>
        </div>
        <p className="order-sum">{nf.format(bottles)} {o.bottles}, {nf.format(bottles * site.litresPerBottle)} {o.litres}</p>
        <div className="order-mode" data-mode={mode} aria-live="polite"><h3>{o.modes[mode].name}</h3><p>{o.modes[mode].text}</p>
          {mode !== "pickup" && <label className="field"><span>{o.commune}</span><select value={commune} onChange={(e) => setCommune(e.target.value)}><option value="">{o.choose}</option>{communes.map((x) => <option key={x}>{x}</option>)}</select></label>}
          {mode === "label" ? <div className="logo-row"><input ref={file} type="file" accept="image/*" hidden onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />
            <button type="button" className="btn btn-line" onClick={() => file.current?.click()}>{logo ? o.logoChange : o.logo}</button>{logo && <button type="button" className="link" onClick={() => setLogo(null)}>{o.logoRemove}</button>}<small>{err ? <strong role="alert">{o.logoError}</strong> : o.logoNote}</small></div>
            : <button type="button" className="link" onClick={() => setPacks(site.labelFrom)}>{o.unlock}</button>}
        </div>
        <div className="order-go"><a className="btn" href={orderHref(msg, o.subject)}>{o.send}</a><button type="button" className="btn btn-line" onClick={copy}>{copied ? o.copied : o.copy}</button><span className="sr" role="status">{copied ? o.copied : ""}</span></div>
      </div>
    </section>
  );
}

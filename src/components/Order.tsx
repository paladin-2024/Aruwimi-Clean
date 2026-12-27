"use client";
import { useEffect, useRef, useState } from "react";
import { communes, site } from "@/content/site";
import type { Content } from "@/content/types";
import { ApiError, getShop, modeFor, newToken, packsAt, place, posFor, type Shop } from "@/lib/order";
import { Bottle } from "./Bottle";
import { Done, type Open } from "./Done";

const LOGO = ["image/png", "image/jpeg", "image/webp"], KEY = "aruwimi.commande";
type Saved = { token: string; reference: string };
const saved = (): Saved | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch { return null; } };

export function Order({ c }: { c: Content }) {
  const o = c.order; const [rules, setRules] = useState<Shop>({ ...site, clientTypes: [], products: [] }), [packs, setPacks] = useState(12), [commune, setCommune] = useState(""), [logo, setLogo] = useState<{ file: File; img: HTMLImageElement } | null>(null), [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false), [fail, setFail] = useState(""), [open, setOpen] = useState<Open | null>(null), [last, setLast] = useState<Saved | null>(null);
  const [name, setName] = useState(""), [text, setText] = useState<string | null>(null), [product, setProduct] = useState(""); // text: null until typed, the name stands in
  const file = useRef<HTMLInputElement>(null), token = useRef("");
  const mode = modeFor(packs, rules), format = rules.products.find((x) => x.id === product) ?? rules.products[0], bottles = packs * (format?.unitsPerBundle ?? site.bottlesPerPack), under = (text ?? name).trim().slice(0, 40), nf = new Intl.NumberFormat("fr"), img = mode === "label" && logo ? logo.img : null;
  const say = (s: string) => s.replace("{d}", String(rules.deliveryFrom)).replace("{l}", String(rules.labelFrom)), pos = posFor(packs, rules);
  useEffect(() => { getShop().then(setRules).catch(() => { /* the usual thresholds stay; the ERP checks them again anyway */ }); setLast(saved()); const t = new URLSearchParams(location.search).get("commande"); if (t) setOpen({ token: t }); }, []);
  useEffect(() => { const pick = (e: Event) => { setCommune((e as CustomEvent<string>).detail); setPacks((p) => Math.max(p, rules.deliveryFrom)); }; addEventListener("commune", pick); return () => removeEventListener("commune", pick); }, [rules]);
  const load = (f?: File) => { if (!f) return; setErr(false); if (!LOGO.includes(f.type) || f.size > 5_000_000) return setErr(true); const i = new Image(); i.onload = () => setLogo({ file: f, img: i }); i.onerror = () => setErr(true); i.src = URL.createObjectURL(f); };
  // the browser's own warnings follow its language, ours are in French
  const must = (text: string) => ({ onInvalid: (e: React.FormEvent<HTMLInputElement | HTMLSelectElement>) => e.currentTarget.setCustomValidity(text), onInput: (e: React.FormEvent<HTMLInputElement | HTMLSelectElement>) => e.currentTarget.setCustomValidity("") });
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy) return; const el = e.currentTarget, f = new FormData(el);
    // kept until the order is in, so that trying again cannot order twice
    f.set("token", (token.current ||= newToken())); f.set("packs", String(packs)); if (img) { f.set("logo", logo!.file); f.set("labelText", under); }
    setBusy(true); setFail("");
    try { const order = await place(f), s = { token: token.current, reference: order.reference }; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private browsing */ } setLast(s); setOpen({ token: s.token, name: name.trim(), order, logo: img, text: under }); token.current = ""; }
    catch (x) { setFail(x instanceof ApiError && x.status === 429 ? o.tooMany : o.failed); }
    setBusy(false);
  };
  const close = () => { setOpen(null); if (location.search) history.replaceState(null, "", location.pathname + location.hash); };
  return (
    <section id="commander" className="order" data-nav="#dff2fb">
      <div className="order-text"><h2>{o.title}</h2><p>{o.intro}</p>{last && <p className="order-last">{o.last} <b>{last.reference}</b> <button type="button" className="link" onClick={() => setOpen({ token: last.token })}>{o.follow}</button></p>}</div>
      <div className="order-stage"><Bottle logo={img} text={under} spin={o.spin} /></div>
      <form className="order-panel" onSubmit={send}>
        <fieldset><legend>{o.groups.quantity}</legend><div className="qty"><div>
          <output className="order-n" htmlFor="packs"><b>{nf.format(packs)}</b> <span>{o.packs[packs > 1 ? 1 : 0]}</span></output>
          <div className="order-slide">
            <button type="button" aria-label={o.less} onClick={() => setPacks((p) => Math.max(1, p - 1))}>−</button>
            <div className="range"><input id="packs" type="range" min={0} max={1000} value={pos} aria-label={o.slider} aria-valuetext={`${packs} ${o.packs[packs > 1 ? 1 : 0]}`} style={{ "--p": `${pos / 10}%` } as React.CSSProperties}
              onChange={(e) => setPacks(packsAt(+e.target.value, rules))} onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 25, PageDown: -25 }[e.key]; if (d) { e.preventDefault(); setPacks((p) => Math.max(1, Math.min(site.maxPacks, p + d))); } }} />
              <i style={{ left: "40%" }}>{rules.deliveryFrom}</i><i style={{ left: "75%" }}>{rules.labelFrom}</i></div>
            <button type="button" aria-label={o.more} onClick={() => setPacks((p) => Math.min(site.maxPacks, p + 1))}>+</button>
          </div>
          <p className="order-sum">{nf.format(bottles)} {o.bottles}{rules.products.length < 2 && `, ${nf.format(bottles * site.litresPerBottle)} ${o.litres}`}</p>
          </div>
          <div className="order-mode" data-mode={mode}><div aria-live="polite"><h3>{o.modes[mode].name}</h3><p>{say(o.modes[mode].text)}</p></div>
            {mode !== "label" && <button type="button" className="link" onClick={() => setPacks(rules.labelFrom)}>{say(o.unlock)}</button>}</div>
        </div></fieldset>
        {mode === "label" && <fieldset><legend>{o.groups.label}</legend>
          <div className="logo-row"><input ref={file} type="file" accept={LOGO.join()} hidden onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />
            <button type="button" className="btn btn-line" onClick={() => file.current?.click()}>{logo ? o.logoChange : o.logo}</button>{logo && <button type="button" className="link" onClick={() => setLogo(null)}>{o.logoRemove}</button>}<small>{err ? <strong role="alert">{o.logoError}</strong> : o.logoNote}</small></div>
          <div className="stage-in"><Bottle logo={img} text={under} spin={o.spin} /></div>
          {logo && <div className="fields">
            <label className="field wide"><span>{o.labelText}</span><input maxLength={40} value={text ?? name.slice(0, 40)} onChange={(e) => setText(e.target.value)} placeholder={o.labelTextHint} data-label-text /></label>
            <label className="field wide"><span>{o.labelNotes} <em>{o.optional}</em></span><textarea name="labelNotes" rows={2} maxLength={1000} placeholder={o.labelNotesHint} /></label></div>}
        </fieldset>}
        <fieldset><legend>{o.groups.you}</legend><div className="fields">
          <label className="field"><span>{o.name}</span><input name="name" value={name} onChange={(e) => setName(e.target.value)} required {...must(o.nameRule)} maxLength={120} pattern=".*\S.*" autoComplete="organization" /></label>
          {rules.clientTypes.length > 0 && <label className="field"><span>{o.type}</span><select name="clientType" required {...must(o.typeRule)} defaultValue=""><option value="">{o.typeChoose}</option>{rules.clientTypes.map((x) => <option key={x}>{x}</option>)}</select></label>}
          <label className="field"><span>{o.phone}</span><input name="phone" type="tel" required {...must(o.phoneRule)} maxLength={30} pattern="\+?([ \(\)\.\-]*[0-9]){9,15}[ \)\.\-]*" autoComplete="tel" placeholder={o.phoneHint} /></label>
          <label className="field"><span>{o.email} <em>{o.optional}</em></span><input name="email" type="email" {...must(o.emailRule)} maxLength={254} autoComplete="email" placeholder={o.emailHint} /></label>
        </div></fieldset>
        <fieldset><legend>{o.groups.order}</legend><div className="fields">
          <label className="field wide"><span>{o.format}</span>{rules.products.length > 0 ? <select name="productId" value={format?.id} onChange={(e) => setProduct(e.target.value)}>{rules.products.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select> : <input readOnly value={o.formatOnly} />}</label>
          <label className="field"><span>{o.slider}</span><input type="number" inputMode="numeric" min={1} max={site.maxPacks} required {...must(o.packsRule)} value={packs} onChange={(e) => { const v = Math.round(+e.target.value); if (v >= 1) setPacks(Math.min(site.maxPacks, v)); }} /></label>
          <label className="field"><span>{o.channel}</span><select name="channel" defaultValue="ZONE_RETAIL">{Object.entries(o.channels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        </div></fieldset>
        <fieldset><legend>{mode === "pickup" ? o.groups.pickup : o.groups.delivery}</legend>{mode === "pickup" && <p>{o.pickupAt}</p>}<div className="fields">
          <label className="field"><span>{mode === "pickup" ? <>{o.communeYours} <em>{o.optional}</em></> : o.commune}</span><select name="commune" required={mode !== "pickup"} {...must(o.communeRule)} value={commune} onChange={(e) => setCommune(e.target.value)}><option value="">{o.choose}</option>{[...communes, o.elsewhere].map((x) => <option key={x}>{x}</option>)}</select></label>
          {mode !== "pickup" && <label className="field"><span>{o.address}</span><input name="address" required {...must(o.addressRule)} pattern=".*\S.*" maxLength={300} autoComplete="street-address" placeholder={o.addressHint} /></label>}
        </div></fieldset>
        <button className="btn order-send" aria-disabled={busy || undefined}>{busy ? o.sending : o.send}</button>
        <p className="order-note" role="status">{fail ? <strong>{fail} {o.call} <a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a>.</strong> : o.privacy}</p>
      </form>
      {open && <Done key={open.token} c={c} open={open} onClose={close} />}
    </section>
  );
}

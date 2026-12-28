"use client";
import { base } from "@/content/site";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Content } from "@/content/types";
import { Pool, type Lettering } from "./Pool";

const FRAMES = 84;
const src = (i: number, small: boolean) => `${base}/media/line/${small ? "s" : "l"}/${String(i).padStart(3, "0")}.avif`;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** 0 when the tall section's top meets the top of the screen, 1 when its end does. */
function useProgress(ref: React.RefObject<HTMLElement | null>, cb: (p: number) => void) {
  const f = useRef(cb); f.current = cb;
  useEffect(() => {
    let raf = 0, cur = -1, target = 0, on = false;
    const read = () => { const r = ref.current!.getBoundingClientRect(); target = clamp(-r.top / Math.max(1, r.height - innerHeight)); };
    const tick = () => { read(); cur = cur < 0 ? target : cur + (target - cur) * 0.2; if (Math.abs(target - cur) < 0.0004) cur = target; f.current(cur); if (on) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { on = true; raf = requestAnimationFrame(tick); } else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); read(); f.current(target); } });
    io.observe(ref.current!); return () => { on = false; cancelAnimationFrame(raf); io.disconnect(); };
  }, [ref]);
}

/** The rail: five zones, one direction. The yellow dot is the one from the logo. */
function Rail({ c, zone, at }: { c: Content; zone: number; at: React.RefObject<HTMLSpanElement | null> }) {
  return (
    <div className="rail" aria-hidden="true">
      <span className="rail-line" /><span className="rail-dot" ref={at} />
      {c.line.zones.map((z, i) => <span key={i} className="rail-stop" data-on={i <= zone || undefined} data-now={i === zone || undefined} style={{ left: `${i * 25}%` }}><b>{i + 1}</b><i>{z.name}</i></span>)}
    </div>
  );
}

/** Scroll-driven film of the bottle. `marks` are the frames at which each caption takes over. */
function Film({ c, from, to, zones, marks, tall }: { c: Content; from: number; to: number; zones: number[]; marks: number[]; tall: string }) {
  const root = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), dot = useRef<HTMLSpanElement>(null);
  const imgs = useRef<(HTMLImageElement | undefined)[]>([]), drawn = useRef(-1);
  const [now, setNow] = useState(0);
  const draw = useCallback((want: number) => {
    let i = want; while (i >= from && !imgs.current[i]) i--; if (i < from) { i = want; while (i <= to && !imgs.current[i]) i++; }
    const im = imgs.current[i]; if (!im || drawn.current === i) return; drawn.current = i;
    const k = cv.current!, x = k.getContext("2d")!; if (k.width !== im.naturalWidth) { k.width = im.naturalWidth; k.height = im.naturalHeight; } x.drawImage(im, 0, 0); k.dataset.live = "1";
  }, [from, to]);
  useEffect(() => {
    const small = innerWidth * Math.min(devicePixelRatio, 2) < 1100 || (navigator as any).connection?.saveData; let stop = false;
    const order: number[] = []; for (const s of [8, 4, 2, 1]) for (let i = from; i <= to; i += s) if (!order.includes(i)) order.push(i); if (!order.includes(to)) order.splice(1, 0, to);
    const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect();
      const next = async () => { while (order.length && !stop) { const i = order.shift()!, im = new Image(); im.src = src(i, !!small); try { await im.decode(); imgs.current[i] = im; if (drawn.current < 0 || Math.abs(drawn.current - i) < 9) { drawn.current = -1; draw(want.current); } } catch { /* a missing frame falls back to its neighbour */ } } };
      for (let n = 0; n < 5; n++) next();
    }, { rootMargin: "1400px" }); near.observe(root.current!); return () => { stop = true; near.disconnect(); };
  }, [from, to, draw]);
  const want = useRef(from);
  useProgress(root, (p) => {
    const q = clamp((p - 0.03) / 0.9), fr = Math.round(from + q * (to - from)); want.current = fr; draw(fr);
    let k = 0; marks.forEach((m, i) => { if (fr >= m) k = i; }); setNow(k);
    if (dot.current) { const a = marks[k], b = marks[k + 1] ?? to; dot.current.style.left = `${Math.min(100, (zones[k] + Math.min(1, (fr - a) / (b - a)) * (k + 1 < marks.length || from === 0 ? 0.98 : 0)) * 25)}%`; }
  });
  return (
    <section ref={root} className="film" data-nav="#2c2e74" style={{ height: tall }}>
      <div className="film-stick">
        <canvas ref={cv} className="film-canvas" aria-hidden="true" />
        <ol className="film-text">
          {zones.map((z, i) => (
            <li key={z} data-now={i === now || undefined}>
              <p className="zone-n">{c.line.zone} {z + 1}</p><h3>{c.line.zones[z].name}</h3><p>{c.line.zones[z].text}</p>
            </li>
          ))}
        </ol>
        <Rail c={c} zone={zones[now]} at={dot} />
      </div>
    </section>
  );
}

function Treatment({ c, lettering }: { c: Content; lettering: Lettering }) {
  const root = useRef<HTMLElement>(null), water = useRef<any>(null), dot = useRef<HTMLSpanElement>(null), p0 = useRef(0);
  const [step, setStep] = useState(0); const n = c.water.steps.length;
  const apply = useCallback((p: number) => {
    p0.current = p; const q = clamp((p - 0.06) / 0.8) * (n - 1), k = Math.min(n - 1, Math.round(q)); setStep(k);
    const clear = [1, 0.5, 0.22, 0.07, 0.02, 0], i = Math.min(n - 2, Math.floor(q)), t = q - i, e = t * t * (3 - 2 * t);
    if (water.current) { water.current.murk = clear[i] + (clear[i + 1] - clear[i]) * e; water.current.uv = clamp((q - 4.35) / 0.4) * (1 - clamp((p - 0.86) / 0.07)); if (!water.current.running) water.current.frame(0); }
    if (root.current) root.current.dataset.nav = clear[i] + (clear[i + 1] - clear[i]) * e > 0.12 ? "deep" : "water"; // dark words once the water is clear
    if (dot.current) dot.current.style.left = `${(2 + p * 0.96) * 25}%`;
  }, [n]);
  useProgress(root, apply);
  const ready = useCallback((w: any) => { water.current = w; w.murk = 1; apply(p0.current); }, [apply]);
  return (
    <section ref={root} className="treat" data-nav="deep">
      <div className="treat-stick">
        <Pool scene="water" lettering={lettering} className="pool" onReady={ready} />
        <div className="treat-card">
          <p className="zone-n">{c.line.zone} 3</p><h3>{c.line.zones[2].name}</h3>
          <ol>{c.water.steps.map((s, i) => <li key={s.name} data-now={i === step || undefined} data-done={i < step || undefined}><b>{s.name}</b><span>{s.text}</span></li>)}</ol>
          <p className="note">{c.water.note}</p>
        </div>
        <p className="sr">{c.water.reveal}</p>
        <Rail c={c} zone={2} at={dot} />
      </div>
    </section>
  );
}

export function Line({ c, lettering }: { c: Content; lettering: Lettering }) {
  return (
    <div id="usine" className="line">
      <header className="line-head" data-nav="#2c2e74"><h2>{c.line.title}</h2><p>{c.line.intro}</p></header>
      <Film c={c} from={0} to={37} zones={[0, 1]} marks={[0, 11]} tall="380vh" />
      <Treatment c={c} lettering={lettering} />
      <Film c={c} from={36} to={FRAMES - 1} zones={[3, 4]} marks={[36, 57]} tall="440vh" />
    </div>
  );
}

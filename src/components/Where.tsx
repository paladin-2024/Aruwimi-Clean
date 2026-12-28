"use client";
import { useState } from "react";
import { communes, type Commune } from "@/content/site";
import type { Content } from "@/content/types";
// Schematic, not surveyed: five communes on the right bank (north), Lubunga alone on the left.
const SHAPES: Record<Commune, { d: string; x: number; y: number }> = {
  Mangobo: { d: "M222 209 L404 176 L424 372 L258 414 Z", x: 326, y: 306 },
  Tshopo: { d: "M418 172 L676 128 L686 268 L430 306 Z", x: 556, y: 226 },
  Makiso: { d: "M431 320 L688 282 L706 470 L520 486 L437 404 Z", x: 574, y: 392 },
  Kabondo: { d: "M690 126 L900 118 L906 318 L702 340 Z", x: 800, y: 234 },
  Kisangani: { d: "M703 354 L908 332 L968 470 L900 520 L720 474 Z", x: 826, y: 428 },
  Lubunga: { d: "M430 598 L560 618 L760 606 L842 640 L806 792 L520 800 L408 720 Z", x: 624, y: 708 },
};
export function Where({ c }: { c: Content }) {
  const [on, setOn] = useState<Commune | "">("");
  const go = () => { dispatchEvent(new CustomEvent("commune", { detail: on })); document.getElementById("commander")?.scrollIntoView({ behavior: "smooth" }); };
  return (
    <section id="ou" className="where" data-nav="#fff200">
      <div className="where-text"><h2>{c.where.title}</h2><p>{c.where.intro}</p>
        <div className="where-pick" role="group" aria-label={c.where.hint}>{communes.map((x) => <button key={x} type="button" aria-pressed={on === x} onClick={() => setOn(on === x ? "" : x)}>{x}</button>)}</div>
        <div className="where-go">{on ? <><p><b>{on}</b>, {(on === "Lubunga" ? c.where.bank.left : c.where.bank.right).toLowerCase()}</p><button type="button" className="btn" onClick={go}>{c.where.order}</button></> : <p>{c.where.hint}</p>}</div>
      </div>
      <figure className="map">
        <svg viewBox="-340 60 1800 780" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`${c.where.title}. ${c.where.schematic}`}>
          <path className="m-water" d="M-1400 300 C-900 380 -500 520 -160 480 C40 456 170 480 270 500 C400 526 470 560 600 566 C760 574 850 570 960 560 C1050 550 1100 640 1230 700 C1400 780 1700 760 2600 1000" strokeWidth="74" />
          <path className="m-water" d="M-250 476 C-200 300 -120 190 40 150 C160 122 300 150 430 122 C600 86 760 40 1230 96 C1500 128 1800 60 2600 20" strokeWidth="20" />
          <path className="m-road" d="M120 412 L262 436 L430 412" /><path className="m-road" d="M940 420 L1120 330 L2600 -60" /><path className="m-road" d="M908 190 L1060 100 L1240 0" />
          {communes.map((x) => <g key={x} className="m-zone" data-on={on === x || undefined} onClick={() => setOn(x)}><path d={SHAPES[x].d} /><text x={SHAPES[x].x} y={SHAPES[x].y}>{x}</text></g>)}
          <g className="m-plant"><circle cx="110" cy="410" r="17" />{c.where.plant.split(", ").map((t, i) => <text key={t} x="68" y={342 + i * 31}>{t}</text>)}</g>
          <text className="m-river" x="-90" y="484">{c.where.river}</text><text className="m-road-t" x="1160" y="366">Bunia</text><text className="m-road-t" x="1110" y="136">Isiro</text><text className="m-river" x="-60" y="150">{c.where.tshopo}</text>
        </svg>
        <figcaption>{c.where.schematic}</figcaption>
      </figure>
      <dl className="roads">{c.where.roads.map((r) => <div key={r.name}><dt>{r.name}</dt><dd>{r.text}</dd></div>)}</dl>
    </section>
  );
}

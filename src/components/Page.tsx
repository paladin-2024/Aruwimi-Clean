import lettering from "@/content/lettering.json";
import { base, site } from "@/content/site";
import type { Content } from "@/content/types";
import { Counter } from "./Counter";
import { Line } from "./Line";
import { Nav } from "./Nav";
import { Order } from "./Order";
import { Pool } from "./Pool";
import { Where } from "./Where";

export function Page({ c }: { c: Content }) {
  const l = lettering; const tel = `tel:${site.phone.replace(/\s/g, "")}`;
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "Product", name: "ARUWIMI-CLEAN", description: c.meta.description, brand: { "@type": "Brand", name: "ARUWIMI-CLEAN" }, manufacturer: { "@type": "Organization", name: "WSC SARL", url: site.parent, telephone: site.phone, email: site.email, address: { "@type": "PostalAddress", addressLocality: "Kisangani", addressRegion: "Tshopo", addressCountry: "CD" } } },
    { "@type": "FAQPage", mainEntity: c.faq.items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) } ] };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <a className="skip" href="#contenu">{c.skip}</a>
      <Nav c={c} />
      <main id="contenu">
        <section className="hero">
          <div className="hero-water" data-nav="water">
            <picture><source media="(max-aspect-ratio: 1/1)" srcSet={`${base}/media/hero-fr-tall.webp`} /><img className="still" src={`${base}/media/hero-fr-wide.webp`} alt="" fetchPriority="high" /></picture>
            <Pool scene="hero" lettering={l.hero} className="pool" />
            <h1 className="sr">{c.hero.h1}</h1>
          </div>
          <div className="hero-edge" data-nav="#fff"><p>{c.hero.sub}</p><div className="hero-cta"><a className="btn" href="#commander">{c.hero.cta}</a><a className="link" href="#usine">{c.hero.second}</a></div></div>
        </section>
        <Counter c={c} />
        <Line c={c} lettering={l.water} />
        <Order c={c} />
        <Where c={c} />
        <section id="qui" className="who" data-nav="#fff"><h2>{c.who.title}</h2><p className="lead">{c.who.lead}</p><dl>{c.who.items.map((i) => <div key={i.k}><dt>{i.k}</dt><dd>{i.v}</dd></div>)}</dl></section>
        <section id="questions" className="faq" data-nav="#fff"><h2>{c.faq.title}</h2><div>{c.faq.items.map((i) => <details key={i.q}><summary>{i.q}</summary><p>{i.a}</p></details>)}</div></section>
      </main>
      <footer className="foot">
        <div className="foot-top" data-nav="#2b9dd7"><h2>{c.footer.close}</h2><div className="foot-links"><a className="btn" href={tel}>{c.footer.call} {site.phone}</a><a className="btn btn-line" href={`mailto:${site.email}`}>{c.footer.write} {site.email}</a></div></div>
        <div className="foot-water" data-nav="deep"><Pool scene="footer" lettering={l.footer} className="pool" /></div>
        <div className="foot-end" data-nav="#fff"><span>{c.footer.by}</span><span>{c.footer.coords}</span><a href={site.parent}>{c.footer.parent}</a></div>
      </footer>
    </>
  );
}

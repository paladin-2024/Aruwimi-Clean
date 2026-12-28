# ARUWIMI-CLEAN, site vitrine

Static Next.js site, in French. The order form sends real orders to the ERP (`/api/public/*`): the order arrives as a draft in Ventes & CRM > Commandes and the visitor follows its status live.

- `npm run dev` (port 3010), `npm run build` (writes `out/`), `npm test`
- Which ERP it talks to: `NEXT_PUBLIC_API_URL` at build time. `npm run dev` uses `http://localhost:8080` (`.env.development`), a build uses the live ERP.
- Where it is published: `NEXT_PUBLIC_SITE_URL` at build time, folder included. Preview for the client: `NEXT_PUBLIC_SITE_URL=https://test.wscsarl.info/aruwimi NEXT_PUBLIC_API_URL=https://test.wscsarl.info npm run build`
- Words: `src/content/fr.ts`. Phone and email: `src/content/site.ts`. Delivery and logo thresholds are read from the ERP.
- Words painted on the pool floor are outlines: change them in `scripts/lettering.py`, then run it. The still images `public/media/hero-fr-*.webp` show the same words and must be captured again.
- Bottle film and pictures: `blender/bottle.py`, then `npm run media`

  `blender -b -P blender/bottle.py -- strip blender/strip a=0 b=84 w=880 h=1100 spp=56`
- The label in `blender/label.svg` is a design proposal, not the printed label.

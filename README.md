# ARUWIMI-CLEAN, site vitrine

Static Next.js site, French at `/`, English at `/en/`. Nothing here talks to the ERP.

- `npm run dev` (port 3010), `npm run build` (writes `out/`), `npm test`
- Words: `src/content/fr.ts`, `en.ts`. Phone, email, WhatsApp, order thresholds: `src/content/site.ts`
- Words painted on the pool floor are outlines: change them in `scripts/lettering.py`, then run it. The still images `public/media/hero-*.webp` show the same words and must be captured again.
- Bottle film and pictures: `blender/bottle.py`, then `npm run media`

  `blender -b -P blender/bottle.py -- strip blender/strip a=0 b=84 w=880 h=1100 spp=56`
- The label in `blender/label.svg` is a design proposal, not the printed label.

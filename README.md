# ARUWIMI-CLEAN, site vitrine

Static Next.js site, in French. The order form sends real orders to the ERP (`/api/public/*`): the order arrives as a draft in Ventes & CRM > Commandes and the visitor follows its status live.

- `npm run dev` (port 3010), `npm run build` (writes `out/`), `npm test`
- Which ERP it talks to: `NEXT_PUBLIC_API_URL` at build time. `npm run dev` uses `http://localhost:8080` (`.env.development`), a build uses the live ERP.
- Words: `src/content/fr.ts`. Phone and email: `src/content/site.ts`. Delivery and logo thresholds are read from the ERP.
- Words painted on the pool floor are outlines: change them in `scripts/lettering.py`, then run it. The still images `public/media/hero-fr-*.webp` show the same words and must be captured again.
- Bottle film and pictures: `blender/bottle.py`, then `npm run media`

  `blender -b -P blender/bottle.py -- strip blender/strip a=0 b=84 w=880 h=1100 spp=56`
- The label in `blender/label.svg` is a design proposal, not the printed label.

## Deployment

The site runs at https://client-eau.wscsarl.info in a read-only, non-root nginx container on 127.0.0.1:8883, behind the server's Apache, which handles https (cPanel account `client`).

- Every pull request and every push to `dev` or `main` is tested, built and tried in the container (`.github/workflows/site.yml`).
- A push to `main` then deploys. GitHub's key can only run `deploy/receive.sh` on the server, which goes back to the previous version if the new one is unhealthy.
- By hand, for the current commit: `deploy/pack.sh | ssh root@2.25.16.64 "/opt/aruwimi-site/receive.sh $(git rev-parse --short HEAD)"`
- Changes to `docker-compose.yml`, `deploy/receive.sh` or `deploy/proxy.conf` must be copied to the server by hand, on purpose.

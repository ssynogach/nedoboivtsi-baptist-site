# Nedoboivtsi Baptist Church website

Bilingual church website with a protected admin panel, events, prayer requests and image uploads, hosted as a Cloudflare Worker through Sites.

## Project structure

- `app/`, `lib/`, `worker/` — pages, server behavior and security controls.
- `public/assets/` — public styles, scripts and optimized images.
- `dist/` — generated deployment output.
- `source-assets/originals/` — original source materials; do not overwrite.
- `.openai/hosting.json` — Sites project binding.

## Content status

- Ukrainian primary content: drafted.
- English overview and donation information: drafted.
- Real church photography and the three pastor profiles: integrated from the 2026-11-29 photo archive.
- Church history and historical YouTube links: available at `/history`. Complete downloadable book: awaiting the full source file.
- Pastor-provided faith, mission, affiliation and legal information: `/about`; repentance, baptism, membership, marriage preparation and pastoral contact: `/next-step`. Source wording is retained in `content/pastor-materials.json`; only unavailable social/feedback contact channels are omitted from the contact UI. Detailed pages remain Ukrainian, with an English notice.
- Prayer requests are stored privately in D1. Email delivery requires runtime email configuration.

## Security checks

See [SECURITY.md](SECURITY.md) for safeguards, test commands and the remaining production configuration. Run `npm run test:security`, `npm run build`, then `npm run test:security:integration` before releasing security changes.

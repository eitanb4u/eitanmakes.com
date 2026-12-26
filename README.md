# Eitan Begayev · Portfolio

An interactive "workbench" portfolio in English and Hebrew. Built with [Astro](https://astro.build) and plain TypeScript; no UI framework.

## Run it locally

```powershell
npm install
npm run dev
```

Then open http://localhost:4321. `/` sends you to `/en/` or `/he/`.

## Where to edit things

| What | File |
| --- | --- |
| Email, booking link, social handles, photo | `src/data/site.ts` |
| Videos on the desk and in the phone | the **EitanMakes app** → Site tab (not in the code) |
| Projects (add, remove, reorder) | `src/data/projects.ts` |
| All text, in both languages (bio, skills, tools, buttons) | `src/data/i18n.ts` |
| Your photo | put it in `public/images/` and set `avatar` in `site.ts` |
| Colors, fonts, motion curves | `src/styles/tokens.css` |

## Book a call

"Book a call" opens a live calendar from the separate **Booking** project (`D:\2027 Projects\Booking`, see its README) in a sheet on the page.

- **Turning it on.** Set `PUBLIC_BOOKING_URL` (in Cloudflare: the Worker's Settings → Build → Variables). Until then the button opens an email draft.
- **Security headers.** `npm run build` runs `scripts/csp.mjs`, which adds a strict Content-Security-Policy and HSTS to `dist/_headers`. Only the site's own scripts and the booking calendar can run.
- **Local development.** `.env.development` points at the local booking server, `http://localhost:8787`.
- **Shareable link.** `eitanmakes.com/#book` opens the calendar directly.

## Videos

`npm run build` first runs `scripts/videos.mjs`. It fetches the videos you manage in the app from `PUBLIC_BOOKING_URL` and bakes them into the site (`src/data/videos.json`, `public/covers/`). If the app can't be reached, the site builds with the saved ones. In the browser, `src/scripts/videos.ts` swaps in anything you changed since the last build.

Run `npm run videos` to refresh them from the local booking server.

## How the language is chosen

1. **On Cloudflare:** `worker/index.js` runs only for `/`. It reads the visitor's country from Cloudflare's IP geolocation. Israel → `/he/`, everywhere else → `/en/`.
2. **The language button** saves the visitor's choice in a `lang` cookie. That choice wins over the IP from then on.
3. **Anywhere else** (local dev, or a host without that function): `src/pages/index.astro` guesses from the time zone and browser language.

## Deploy: GitHub → Cloudflare (Worker)

The site runs as a Cloudflare Worker with static assets (`wrangler.jsonc`). Every push to `main` builds and deploys it.

1. In Cloudflare, go to **Compute → Workers & Pages → Create application → From Git repository → Continue with GitHub**, then pick this repository (give the Cloudflare GitHub app access to this repository only).
2. Build settings:
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Build variable: `PUBLIC_BOOKING_URL` = `https://book.eitanmakes.com` (the build stops if it's missing while the booking sheet is on the site).
   - The `.node-version` file pins Node 24, which Astro 7 needs.
3. Deploying attaches `eitanmakes.com` and `www.eitanmakes.com` (from `routes` in `wrangler.jsonc`), with their DNS records and https certificates.
4. Only `/` runs code (`worker/index.js`: language pick, www/http → https://eitanmakes.com). Every other file is served directly, so a traffic spike doesn't use up the free plan's daily request limit, which the booking system shares.

Try the Worker locally: `npm run build`, then `npx wrangler dev`.

## Shortcuts on the site

- `⌘K` / `Ctrl K` / `/` opens the command menu.
- On desktop, every card on the desk can be dragged and thrown. **Tidy up** puts them back.
- Bug, the desk cat, roams the desk on desktop and pushes cards around (they slide back). Click him to hear him talk, or pick him up and drop him somewhere else. He naps if nobody moves for 30 seconds.
- Footer swatches change the desk mat color.

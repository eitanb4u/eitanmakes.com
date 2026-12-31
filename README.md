# eitanmakes.com

My portfolio: a workbench you can play with, in English and Hebrew.

**Live at [eitanmakes.com](https://eitanmakes.com)**

I'm Eitan Begayev. I build hardware and software, with AI, and share the process on [TikTok](https://www.tiktok.com/@eitanmakes), [Instagram](https://www.instagram.com/eitanmakes/) and [X](https://x.com/eitanmakes).

## What's on the desk

- **Everything moves.** On desktop, drag and throw any card. **Tidy up** puts them back.
- **Bug, the desk cat,** roams around and pushes cards. Click him to hear him talk, or pick him up. He naps when nobody moves.
- **My latest videos,** on the desk and in the phone further down.
- **Book a call** opens a live calendar right on the page. [eitanmakes.com/#book](https://eitanmakes.com/#book) goes straight to it.
- **Command menu:** `⌘K`, `Ctrl K` or `/`.
- **Desk mat colors:** pick one in the footer.

## Built with

- [Astro](https://astro.build) and plain TypeScript, with no UI framework
- Hand-written CSS, with full right-to-left support for Hebrew
- [Cloudflare Workers](https://workers.cloudflare.com) for hosting
- A strict Content-Security-Policy, generated on every build

## Run it locally

You need the Node version in `.node-version`.

```sh
npm install
npm run dev
```

Then open the address it prints. Without a `PUBLIC_BOOKING_URL`, "Book a call" and the contact form open an email draft, and the videos come from the saved copy in the repo.

## Where things are

| What | Where |
| --- | --- |
| Links and identity | `src/data/site.ts` |
| Projects | `src/data/projects.ts` |
| All text, in both languages | `src/data/i18n.ts` |
| Colors, fonts and motion | `src/styles/tokens.css` |
| The desk and Bug | `src/scripts/desk.ts`, `src/scripts/cat.ts` |
| Language pick on the first visit | `worker/index.js` |

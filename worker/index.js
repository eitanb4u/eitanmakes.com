/**
 * The site's Cloudflare Worker. Every page and file is served straight from dist/ (free and fast);
 * this code runs only for the bare address "/" (see run_worker_first in wrangler.jsonc). There it:
 *   - sends www and plain http to https://eitanmakes.com (one address for links and search engines),
 *   - picks the language before any HTML is sent:
 *       1. a saved choice (the `lang` cookie set by the language switch), else
 *       2. the visitor's country from Cloudflare's IP geolocation: Israel → Hebrew, everyone else → English.
 */
const LANGS = ['en', 'he'];
const LOCAL = ['localhost', '127.0.0.1'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/') return env.ASSETS.fetch(request);

    const cookie = request.headers.get('Cookie') || '';
    const saved = cookie.match(/(?:^|;\s*)lang=(en|he)(?:;|$)/);
    let lang = saved ? saved[1] : null;
    if (!LANGS.includes(lang)) {
      const country = (request.cf && request.cf.country) || '';
      lang = country.toUpperCase() === 'IL' ? 'he' : 'en';
    }

    if (!LOCAL.includes(url.hostname)) {
      url.protocol = 'https:';
      url.hostname = url.hostname.replace(/^www\./, '');
    }
    url.pathname = `/${lang}/`;
    return new Response(null, {
      status: 302,
      headers: {
        Location: url.toString(),
        // The answer depends on who is asking: never cache it in a shared cache.
        'Cache-Control': 'private, no-store',
        Vary: 'Cookie',
      },
    });
  },
};

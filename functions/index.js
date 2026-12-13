/**
 * Cloudflare Pages Function for "/" only.
 * Picks the language before any HTML is sent:
 *   1. a saved choice (the `lang` cookie set by the language switch), else
 *   2. the visitor's country from Cloudflare's IP geolocation: Israel → Hebrew, everyone else → English.
 * Every other path is served as a static file and never runs this code.
 */
const LANGS = ['en', 'he'];

export function onRequest({ request }) {
  const url = new URL(request.url);
  const cookie = request.headers.get('Cookie') || '';
  const saved = cookie.match(/(?:^|;\s*)lang=(en|he)(?:;|$)/);

  let lang = saved ? saved[1] : null;
  if (!LANGS.includes(lang)) {
    const country = (request.cf && request.cf.country) || request.headers.get('CF-IPCountry') || '';
    lang = country.toUpperCase() === 'IL' ? 'he' : 'en';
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
}

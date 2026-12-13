/**
 * After `astro build`: write the site's security headers into dist/_headers (Cloudflare serves them with every file).
 *
 * The Content-Security-Policy only lets the browser run this site's own files, the booking panel from
 * PUBLIC_BOOKING_URL, and the few small inline scripts Astro puts in the pages, each pinned by its
 * SHA-256 fingerprint. If anyone ever managed to inject a script into a page, the browser would refuse it.
 * The fingerprints are recomputed on every build, so editing those scripts can never break the site.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? htmlFiles(join(dir, e.name)) : e.name.endsWith('.html') ? [join(dir, e.name)] : [],
  );
}

// Every inline script the browser would run (JSON data blocks don't run, so they need no fingerprint).
const hashes = new Set();
let bookingOn = false;
for (const file of htmlFiles(DIST)) {
  const html = readFileSync(file, 'utf8');
  if (html.includes('data-book-sheet')) bookingOn = true;
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc\s*=/i.test(attrs) || /type\s*=\s*["']?application\/(ld\+)?json/i.test(attrs) || !body.trim()) continue;
    hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }
}

// The booking system's address (same value the site was built with).
let booking = '';
try {
  booking = process.env.PUBLIC_BOOKING_URL ? new URL(process.env.PUBLIC_BOOKING_URL).origin : '';
} catch {
  throw new Error(`PUBLIC_BOOKING_URL is not a valid address: ${process.env.PUBLIC_BOOKING_URL}`);
}

// The calendar is built into the pages but its address isn't known here: the policy would block it.
if (bookingOn && !booking) {
  throw new Error('The booking calendar is on, but PUBLIC_BOOKING_URL is not set. Set the address there (not in site.ts) so the security policy allows it.');
}

const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...hashes].join(' ')} ${booking} https://static.cloudflareinsights.com`,
  "style-src 'self' 'unsafe-inline'", // style="" attributes and the booking panel's own styles
  "img-src 'self' data: https:",
  "font-src 'self' data:", // small font files are inlined by the build
  `connect-src 'self' ${booking} https://cloudflareinsights.com`,
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' mailto:",
  "object-src 'none'",
  'upgrade-insecure-requests',
]
  .map((d) => d.replace(/\s+/g, ' ').trim())
  .join('; ');

const extra = [
  `  Content-Security-Policy: ${csp}`,
  // Browsers only ever use https for eitanmakes.com and every subdomain (two years).
  '  Strict-Transport-Security: max-age=63072000; includeSubDomains',
  '  Cross-Origin-Opener-Policy: same-origin',
].join('\n');

const path = join(DIST, '_headers');
const headers = readFileSync(path, 'utf8');
if (!/^\/\*\s*$/m.test(headers)) throw new Error('dist/_headers has no "/*" block to add the policy to');
writeFileSync(path, headers.replace(/^\/\*\s*$/m, (m) => `${m}\n${extra}`));
console.log(`✓ security headers written (${hashes.size} inline script fingerprints${booking ? `, booking: ${booking}` : ', no booking URL'})`);

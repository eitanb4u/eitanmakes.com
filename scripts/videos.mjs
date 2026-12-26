/**
 * Before `astro build`: fetch the videos you manage in the EitanMakes app (the Booking project) and
 * bake them into the site: src/data/videos.json + public/covers/.
 *
 * Both are committed, so if the app can't be reached the site simply builds with the last known videos.
 * A build can never fail because of this step.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DATA = 'src/data/videos.json';
const COVERS = 'public/covers';
const EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };
const LINK = {
  tiktok: /^https:\/\/www\.tiktok\.com\/@[\w.-]+\/(video|photo)\/\d+$/,
  instagram: /^https:\/\/www\.instagram\.com\/(p|reel)\/[\w-]+\/$/,
  x: /^https:\/\/x\.com\/\w+\/status\/\d+$/,
};

const count = (v) => (Number.isInteger(v) && v > 0 && v < 1000 ? v : null);
/** Only exactly what we expect goes into the public site. */
function clean(p) {
  if (!LINK[p?.platform]?.test(p.url) || !/^[0-9a-f]{32}$/.test(p.cover) || !/^[\w-]{1,64}$/.test(p.id)) throw new Error('unexpected video data');
  const text = (v) => (typeof v === 'string' ? v.slice(0, 90) : '');
  return { id: p.id, platform: p.platform, url: p.url, en: text(p.en), he: text(p.he), episode: count(p.episode), episodes: count(p.episodes), cover: p.cover };
}

async function main() {
  const base = process.env.PUBLIC_BOOKING_URL;
  if (!base) return console.log('• videos: PUBLIC_BOOKING_URL is not set, keeping the saved ones');
  const get = async (path) => {
    const r = await fetch(new URL(path, base), { signal: AbortSignal.timeout(15_000) });
    if (!r.ok) throw new Error(`${path} answered ${r.status}`);
    return r;
  };

  const live = await (await get('/api/public/posts')).json();
  if (typeof live.version !== 'string' || !Array.isArray(live.posts) || !Array.isArray(live.desk)) throw new Error('unexpected answer');
  const posts = live.posts.map(clean);
  const files = existsSync(COVERS) ? readdirSync(COVERS) : [];
  const fresh = [];
  for (const p of posts) {
    let name = files.find((f) => f.startsWith(`${p.cover}.`));
    if (!name) {
      const r = await get(`/api/public/cover/${p.cover}`);
      const ext = EXT[r.headers.get('content-type')];
      const bytes = Buffer.from(await r.arrayBuffer());
      if (!ext || bytes.length > 400_000) throw new Error('unexpected cover');
      name = `${p.cover}.${ext}`;
      fresh.push([name, bytes]);
    }
    p.src = `/covers/${name}`;
  }

  // Everything arrived: only now touch the files.
  mkdirSync(COVERS, { recursive: true });
  for (const [name, bytes] of fresh) writeFileSync(join(COVERS, name), bytes);
  const used = new Set(posts.map((p) => p.src.slice('/covers/'.length)));
  for (const f of files) if (/^[0-9a-f]{32}\.(webp|jpg|png)$/.test(f) && !used.has(f)) rmSync(join(COVERS, f));
  const ids = new Set(posts.map((p) => p.id));
  const next = `${JSON.stringify({ version: live.version, posts, desk: live.desk.filter((id) => ids.has(id)) }, null, 2)}\n`;
  if (!existsSync(DATA) || readFileSync(DATA, 'utf8') !== next) writeFileSync(DATA, next);
  console.log(`✓ videos: ${posts.length} from the app (${fresh.length} new covers)`);
}

await main().catch((e) => console.warn(`! videos: ${e.message}. Building with the saved ones.`));

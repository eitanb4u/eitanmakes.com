/**
 * Keeps the videos fresh: the page is built with them baked in, and when you've changed something in the
 * app since that build, this swaps the polaroids and the phone feed in place. If the app can't be reached,
 * nothing happens: the baked-in videos are already on the page.
 */
import { videoLabel, videoMeta, videoTitle, type Video } from '../data/videos-shared';
import type { Lang } from '../data/site';

interface Baked {
  api: string;
  version: string;
  covers: Record<string, string>;
  episode: string;
  feed: number;
}

const HOSTS: Record<string, string> = { tiktok: 'www.tiktok.com', instagram: 'www.instagram.com', x: 'x.com' };
const safe = (v: Video) => {
  try {
    const u = new URL(v.url);
    return u.protocol === 'https:' && u.hostname === HOSTS[v.platform] && /^[0-9a-f]{32}$/.test(v.cover);
  } catch {
    return false;
  }
};

export function initVideos() {
  const block = document.querySelector('[data-videos]');
  if (!block) return;
  const baked = JSON.parse(block.textContent || '{}') as Baked;
  if (!baked.api) return;
  const lang = document.documentElement.lang as Lang;
  const icons = document.querySelector<HTMLTemplateElement>('[data-video-icons]')!;

  function fill(el: HTMLElement, v: Video) {
    const title = videoTitle(v, lang);
    const meta = videoMeta(v, baked.episode);
    const img = el.querySelector<HTMLImageElement>('[data-v-img]')!;
    const src = baked.covers[v.cover] ?? `${baked.api}/api/public/cover/${v.cover}`;
    if (img.getAttribute('src') !== src) img.src = src;
    const t = el.querySelector<HTMLElement>('[data-v-title]')!;
    t.textContent = title.text;
    t.lang = title.lang;
    t.dir = title.dir;
    el.querySelector('[data-v-meta]')!.textContent = meta;
    const ico = icons.content.querySelector(`[data-p="${v.platform}"]`)?.firstElementChild;
    const badge = el.querySelector<HTMLElement>('[data-v-ico]')!;
    badge.dataset.p = v.platform;
    if (ico) badge.replaceChildren(ico.cloneNode(true));
    if (el instanceof HTMLAnchorElement) el.href = v.url;
    el.hidden = false;
    return videoLabel(v, lang, baked.episode);
  }

  async function refresh() {
    const r = await fetch(`${baked.api}/api/public/posts`, { credentials: 'omit' });
    if (!r.ok) return;
    const live = (await r.json()) as { version: string; posts: Video[]; desk: string[] };
    if (live.version === baked.version || !Array.isArray(live.posts)) return;
    const posts = live.posts.filter(safe);
    const desk = live.desk.map((id) => posts.find((p) => p.id === id)).filter((p): p is Video => !!p);

    // The cards themselves stay (they can be dragged, and Bug knows them): only what's on them changes.
    document.querySelectorAll<HTMLElement>('[data-video-spot]').forEach((el, i) => {
      const v = desk[i];
      if (v) el.setAttribute('aria-label', fill(el, v));
      else el.hidden = true;
    });

    const phone = document.querySelector<HTMLElement>('[data-video-phone]');
    const feed = phone?.querySelector<HTMLElement>('.feed');
    const model = feed?.querySelector<HTMLElement>('.feed-item');
    if (!phone || !feed || !model) return;
    const list = posts.slice(0, baked.feed);
    phone.hidden = !list.length;
    const cards = [...list, ...list].map((v) => {
      const card = model.cloneNode(true) as HTMLElement;
      fill(card, v);
      return card;
    });
    if (cards.length) feed.replaceChildren(...cards);
    feed.style.setProperty('--n', String(list.length));
  }

  const go = () => void refresh().catch(() => {});
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 });
  else setTimeout(go, 800);
}

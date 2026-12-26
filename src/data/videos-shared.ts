/** What the build and the browser both need to show a video. */
import type { Lang } from './site';

export interface Video {
  id: string;
  platform: 'tiktok' | 'instagram' | 'x';
  url: string;
  en: string;
  he: string;
  episode: number | null;
  episodes: number | null;
  cover: string;
  /** The baked-in cover file. */
  src: string;
}

/** The title in the page's language, or the other one if that's all there is. */
export const videoTitle = (v: Pick<Video, 'en' | 'he'>, lang: Lang) => {
  const own = v[lang];
  const as: Lang = own ? lang : lang === 'en' ? 'he' : 'en';
  return { text: own || v[as], lang: as, dir: as === 'he' ? 'rtl' : 'ltr' } as const;
};
/** What a screen reader says for the card: title, episode if it has one, and where it opens. */
export const videoLabel = (v: Pick<Video, 'platform' | 'episode' | 'episodes' | 'en' | 'he'>, lang: Lang, episodeWord: string) =>
  [videoTitle(v, lang).text, v.episode && videoMeta(v, episodeWord), videoMeta({ ...v, episode: null }, '')].filter(Boolean).join(' · ');
export const videoMeta = (v: Pick<Video, 'platform' | 'episode' | 'episodes'>, episodeWord: string) =>
  v.episode ? `${episodeWord} ${v.episode}${v.episodes ? `/${v.episodes}` : ''}` : { tiktok: 'TikTok', instagram: 'Instagram', x: 'X' }[v.platform];

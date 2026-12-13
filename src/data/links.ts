import { site, type Lang } from './site';
import { dict } from './i18n';

/** "Book a call": your booking page (opened in a sheet by book.ts), or an email draft until you have one. */
export const bookMailto = (lang: Lang) => `mailto:${site.email}?subject=${encodeURIComponent(dict[lang].contact.bookSubject)}`;
export const bookHref = (lang: Lang) => (site.bookingUrl ? `${site.bookingUrl}/?lang=${lang}` : bookMailto(lang));

export const bookIsExternal = Boolean(site.bookingUrl);

export const otherLang = (lang: Lang): Lang => (lang === 'en' ? 'he' : 'en');

export const socialMeta = {
  tiktok: { name: 'TikTok', icon: 'tiktok' },
  instagram: { name: 'Instagram', icon: 'instagram' },
  x: { name: 'X', icon: 'x' },
} as const;

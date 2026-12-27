/**
 * ─────────────────────────────────────────────────────────────
 *  SITE SETTINGS: the one file to edit for links & identity.
 * ─────────────────────────────────────────────────────────────
 */

export const languages = ['en', 'he'] as const;
export type Lang = (typeof languages)[number];

export const site = {
  /** Your public email (shown on the site + used by the contact form). */
  email: 'eitanmakes@gmail.com',

  /**
   * The booking calendar's address.
   * "Book a call" opens its calendar in a sheet right here on the site.
   * While empty, "Book a call" opens an email draft titled "Let's book a call".
   */
  bookingUrl: ((import.meta.env.PUBLIC_BOOKING_URL as string | undefined) || '').replace(/\/$/, ''),

  /** Your handle, the same on TikTok, Instagram and X. */
  handle: 'eitanmakes',
  socials: {
    tiktok: 'https://www.tiktok.com/@eitanmakes',
    instagram: 'https://www.instagram.com/eitanmakes/',
    x: 'https://x.com/eitanmakes',
  },

  /** Your GitHub (a different username from the socials). */
  github: { user: 'eitanb4u', url: 'https://github.com/eitanb4u' },

  /** Your photo, in /public/images/ (a big one for About, a small one for the desk card).
   *  Leave avatar empty to show a monogram instead. */
  avatar: '/images/eitan.webp',
  avatarSmall: '/images/eitan-sm.webp',
  /** The picture link previews show (WhatsApp, X, iMessage…). */
  shareImage: '/images/eitan.jpg',

  /** Links for the "tools I use" card. */
  toolLinks: {
    'Claude Code': 'https://claude.com/product/claude-code',
    Codex: 'https://openai.com/codex/',
    'VS Code': 'https://code.visualstudio.com',
    Figma: 'https://www.figma.com',
    'T3 Code': 'https://t3.codes',
    Antigravity: 'https://antigravity.google',
    GitHub: 'https://github.com/eitanb4u',
    Cloudflare: 'https://www.cloudflare.com',
    Spaceship: 'https://www.spaceship.com',
  } as Record<string, string>,

  /** Shown in the "local time" widget. */
  timeZone: 'Asia/Jerusalem',

  /** Is the "Available for new builds" dot green? */
  available: true,
} as const;

export type SocialKey = keyof typeof site.socials;

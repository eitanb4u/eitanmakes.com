/**
 * ─────────────────────────────────────────────────────────────
 *  PROJECTS — add a new project by copying one object below.
 *
 *  kind     → decides the device frame it's shown in:
 *             'web' (browser) · 'desktop' (app window) · 'mobile' (phone) · 'hardware' (circuit board)
 *  status   → 'shipped' · 'building' · 'prototype'
 *  visual   → which built-in mock screen to draw (see ProjectVisual.astro).
 *             Later you can swap this for real screenshots/videos.
 *  mock     → true = placeholder project. Delete those before launch.
 * ─────────────────────────────────────────────────────────────
 */
import type { Lang } from './site';

export type ProjectKind = 'web' | 'desktop' | 'mobile' | 'hardware';
export type ProjectStatus = 'shipped' | 'building' | 'prototype';

type L = Record<Lang, string>;

export interface Project {
  slug: string;
  name: string;
  kind: ProjectKind;
  status: ProjectStatus;
  year: string;
  accent: string;
  visual: 'sorty' | 'pulse' | 'sprout' | 'loop';
  tagline: L;
  description: L;
  stack: string[];
  journey: { when: L; what: L }[];
  links: { visit?: string; source?: string };
  featured?: boolean;
  mock?: boolean;
}

export const projects: Project[] = [
  {
    slug: 'sorty',
    name: 'Sorty',
    kind: 'desktop',
    status: 'shipped',
    year: '2026',
    accent: '#0a84ff',
    visual: 'sorty',
    featured: true,
    tagline: {
      en: 'The cleanup crew for your messy folders.',
      he: 'צוות הניקיון של התיקיות המבולגנות שלכם.',
    },
    description: {
      en: 'A free, open-source Windows app that tidies any folder in one click. Point it at Downloads, your Desktop or that one drive, and every file moves into a neat folder for its kind: images, PDFs, documents, videos, audio. Preview the moves first, put a folder on a schedule, and undo the last clean. It only moves files, never deletes them.',
      he: 'אפליקציית Windows חינמית בקוד פתוח שמסדרת כל תיקייה בלחיצה אחת. מכוונים אותה להורדות, לשולחן העבודה או לכונן ההוא, וכל קובץ עובר לתיקייה מסודרת לפי הסוג שלו: תמונות, PDF, מסמכים, סרטונים, אודיו. אפשר לראות תצוגה מקדימה לפני, לתזמן ניקוי קבוע ולבטל את הניקוי האחרון. היא רק מזיזה קבצים, אף פעם לא מוחקת.',
    },
    stack: ['Tauri', 'Rust', 'TypeScript', 'Claude'],
    journey: [
      { when: { en: 'Day 1', he: 'יום 1' }, what: { en: 'Got fed up with my Downloads folder', he: 'נמאס לי מתיקיית ההורדות' } },
      { when: { en: 'Day 2', he: 'יום 2' }, what: { en: 'First prototype, built with AI', he: 'אב־טיפוס ראשון, נבנה עם AI' } },
      { when: { en: 'Week 2', he: 'שבוע 2' }, what: { en: 'Undo, rules & a real UI', he: 'ביטול, חוקים וממשק אמיתי' } },
      { when: { en: 'Shipped', he: 'הושק' }, what: { en: 'Out in the world', he: 'יצא לעולם' } },
    ],
    links: { visit: 'https://www.trysorty.com', source: 'https://github.com/eitanb4u/sorty' },
  },
  {
    slug: 'sprout',
    name: 'Sprout',
    kind: 'hardware',
    status: 'prototype',
    year: '2026',
    accent: '#30d158',
    visual: 'sprout',
    mock: true,
    tagline: { en: 'A tiny board that keeps my plants alive.', he: 'לוח קטן שמשאיר את העציצים שלי בחיים.' },
    description: {
      en: 'An ESP32 soil-moisture sensor with a custom PCB and a 3D-printed case. It waters the plant when the soil gets dry and pings my phone.',
      he: 'חיישן לחות קרקע מבוסס ESP32 עם מעגל מודפס בעיצוב אישי ומארז מודפס בתלת־ממד. הוא משקה את העציץ כשהאדמה מתייבשת ושולח התראה לטלפון.',
    },
    stack: ['ESP32', 'C++', 'KiCad', '3D printing'],
    journey: [
      { when: { en: 'Week 1', he: 'שבוע 1' }, what: { en: 'Breadboard + a thirsty basil', he: 'מטריצה ובזיליקום צמא' } },
      { when: { en: 'Week 3', he: 'שבוע 3' }, what: { en: 'Designed the PCB in KiCad', he: 'עיצוב המעגל ב-KiCad' } },
      { when: { en: 'Now', he: 'עכשיו' }, what: { en: 'Printing case v2', he: 'מדפיס מארז גרסה 2' } },
    ],
    links: {},
  },
  {
    slug: 'pulse',
    name: 'Pulse',
    kind: 'web',
    status: 'building',
    year: '2026',
    accent: '#ff375f',
    visual: 'pulse',
    mock: true,
    tagline: { en: 'A live dashboard for every sensor in my home.', he: 'דשבורד חי לכל חיישן בבית שלי.' },
    description: {
      en: 'A real-time web dashboard that collects data from my gadgets (temperature, plants, power) and turns it into calm, readable charts.',
      he: "דשבורד ווב בזמן אמת שאוסף נתונים מהגאדג'טים שלי (טמפרטורה, עציצים, חשמל) והופך אותם לגרפים רגועים וברורים.",
    },
    stack: ['TypeScript', 'React', 'Cloudflare', 'WebSockets'],
    journey: [
      { when: { en: 'Week 1', he: 'שבוע 1' }, what: { en: 'Sketched the dashboard on paper', he: 'שרטוט הדשבורד על נייר' } },
      { when: { en: 'Week 2', he: 'שבוע 2' }, what: { en: 'Live data from Sprout', he: 'נתונים חיים מ-Sprout' } },
      { when: { en: 'Now', he: 'עכשיו' }, what: { en: 'Polishing the charts', he: 'ליטוש הגרפים' } },
    ],
    links: {},
  },
  {
    slug: 'loop',
    name: 'Loop',
    kind: 'mobile',
    status: 'building',
    year: '2026',
    accent: '#ff9f0a',
    visual: 'loop',
    mock: true,
    tagline: { en: 'Habits that feel like a game.', he: 'הרגלים שמרגישים כמו משחק.' },
    description: {
      en: 'A mobile habit tracker with satisfying rings, streaks and a gentle AI coach that adapts to your week.',
      he: 'אפליקציית מעקב הרגלים עם טבעות מספקות, רצפים ומאמן AI עדין שמתאים את עצמו לשבוע שלכם.',
    },
    stack: ['React Native', 'Expo', 'Claude API'],
    journey: [
      { when: { en: 'Day 1', he: 'יום 1' }, what: { en: 'One prompt, one rough prototype', he: 'פרומפט אחד, אב־טיפוס גס אחד' } },
      { when: { en: 'Week 2', he: 'שבוע 2' }, what: { en: 'Rings + streak animations', he: 'טבעות ואנימציות רצף' } },
      { when: { en: 'Now', he: 'עכשיו' }, what: { en: 'Beta testing with friends', he: 'בטא עם חברים' } },
    ],
    links: {},
  },
];

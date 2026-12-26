/**
 * ─────────────────────────────────────────────────────────────
 *  PROJECTS — add a new project by copying one object below.
 *
 *  kind     → decides the device frame it's shown in:
 *             'web' (browser) · 'desktop' (app window) · 'mobile' (phone) · 'hardware' (circuit board)
 *  status   → 'shipped' · 'building' · 'prototype'
 *  visual   → the picture on the card (see ProjectVisual.astro). Real screenshots live in
 *             public/images/work/.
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
  visual: 'sorty' | 'scratchpad' | 'breadbox';
  tagline: L;
  description: L;
  stack: string[];
  journey: { when: L; what: L }[];
  links: { visit?: string; visitLabel?: L; source?: string };
  featured?: boolean;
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
    slug: 'scratchpad',
    name: 'Scratchpad',
    kind: 'web',
    status: 'shipped',
    year: '2026',
    accent: '#2d6b4d',
    visual: 'scratchpad',
    tagline: {
      en: 'A cutting mat in your browser. Bug lives in it.',
      he: 'משטח עבודה בתוך הדפדפן. באג גר בו.',
    },
    description: {
      en: 'Sticky notes, checklists, pictures and a whiteboard you draw on, plus a launcher for the apps and sites you use most. Keep a separate board for every topic. Everything stays in your browser on your device, nothing is sent anywhere, and it works with no connection too.',
      he: "פתקים, רשימות, תמונות ולוח ציור, ולצידם קיצורים לאפליקציות ולאתרים שאתם הכי משתמשים בהם. אפשר לפתוח לוח נפרד לכל נושא. הכול נשמר בדפדפן במכשיר שלכם, שום דבר לא נשלח לשום מקום, וזה עובד גם בלי אינטרנט.",
    },
    stack: ['TypeScript', 'Vite', 'Offline-first', 'Claude'],
    journey: [
      { when: { en: 'The itch', he: 'הבעיה' }, what: { en: 'Tired of losing notes', he: 'נמאס לי לאבד פתקים' } },
      { when: { en: 'Dec 13', he: '13 בדצמבר' }, what: { en: 'First version, then boards, pictures and text the same day', he: 'גרסה ראשונה, ובאותו יום גם לוחות, תמונות וטקסט' } },
      { when: { en: 'Dec 24', he: '24 בדצמבר' }, what: { en: 'Shown in episode 8', he: 'הוצג בפרק 8' } },
    ],
    links: { visit: 'https://eitanb4u.github.io/scratchpad/', source: 'https://github.com/eitanb4u/scratchpad' },
  },
  {
    slug: 'breadbox',
    name: 'Breadbox',
    kind: 'mobile',
    status: 'shipped',
    year: '2026',
    accent: '#d64541',
    visual: 'breadbox',
    tagline: {
      en: 'Every electronics part you own, in your pocket.',
      he: 'כל רכיבי האלקטרוניקה שלכם, בכיס.',
    },
    description: {
      en: 'An Android app that keeps track of your boards, sensors, motors and resistors. Snap a photo and an AI of your choice fills in the name and specs. Projects reserve the parts they need, so you always know what is really free, and every change can be undone. The data sits in your own free Supabase database.',
      he: 'אפליקציית Android שעוקבת אחרי הלוחות, החיישנים, המנועים והנגדים שלכם. מצלמים רכיב, ו-AI לבחירתכם ממלא את השם והמפרט. פרויקטים שומרים לעצמם את הרכיבים שהם צריכים, אז תמיד ברור מה באמת פנוי, וכל שינוי אפשר לבטל. הנתונים יושבים במסד Supabase חינמי משלכם.',
    },
    stack: ['React Native', 'Expo', 'TypeScript', 'Supabase', 'Claude'],
    journey: [
      { when: { en: 'Dec 14', he: '14 בדצמבר' }, what: { en: 'First working version', he: 'גרסה ראשונה עובדת' } },
      { when: { en: 'Dec 20', he: '20 בדצמבר' }, what: { en: 'First test on a real phone, then polish', he: 'בדיקה ראשונה על טלפון אמיתי, ואז ליטוש' } },
      { when: { en: 'Shipped', he: 'הושק' }, what: { en: 'Version 1.0 is out as a free download', he: 'גרסה 1.0 זמינה להורדה בחינם' } },
    ],
    links: {
      visit: 'https://github.com/eitanb4u/breadbox/releases/latest',
      visitLabel: { en: 'Get the app', he: 'להורדת האפליקציה' },
      source: 'https://github.com/eitanb4u/breadbox',
    },
  },
];

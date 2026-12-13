/** Small shared UI helpers: strings, toasts, dialogs, clipboard, mat, language. */
import { reducedMotion } from './spring';

export interface ClientStrings {
  lang: 'en' | 'he';
  toast: { copied: string; tidied: string; mat: string; copyFailed: string };
  mats: Record<string, string>;
  mascot: string[];
  palette: { lang: string };
  email: string;
  booking: { title: string; close: string; nextFree: string; today: string; tomorrow: string; booked: string; bookedNoInvite: string; loadFailed: string; openPage: string; orEmail: string };
  timeZone: string;
  locale: string;
}

const el = document.getElementById('client-strings');
export const strings: ClientStrings = el ? JSON.parse(el.textContent || '{}') : ({} as ClientStrings);

export const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);

export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/* ── Toasts ── */
const CHECK =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

export function toast(message: string) {
  const region = document.querySelector('[data-toasts]');
  if (!region) return;
  while (region.children.length >= 3) region.firstElementChild?.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span class="toast-icon">${CHECK}</span>`;
  const text = document.createElement('span');
  text.textContent = message;
  t.append(text);
  region.append(t);
  setTimeout(() => {
    t.classList.add('is-out');
    setTimeout(() => t.remove(), 240);
  }, 2600);
}

/* ── Dialogs: animated close ── */
export function closeDialog(dlg: HTMLDialogElement, after?: () => void) {
  if (!dlg.open || dlg.classList.contains('is-closing')) return;
  const finish = () => {
    dlg.classList.remove('is-closing');
    dlg.close();
    after?.();
  };
  if (reducedMotion()) return finish();
  dlg.classList.add('is-closing');
  setTimeout(finish, 230);
}

/** Esc + backdrop click close a dialog with the exit animation. */
export function wireDialog(dlg: HTMLDialogElement, onClose?: () => void) {
  dlg.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeDialog(dlg, onClose);
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) closeDialog(dlg, onClose);
  });
}

/* ── Clipboard ── */
export async function copyEmail(button?: HTMLElement | null) {
  const email = strings.email;
  try {
    await navigator.clipboard.writeText(email);
    toast(strings.toast.copied);
    if (button) {
      button.classList.remove('is-done');
      void button.offsetWidth; // restart the pop animation
      button.classList.add('is-done');
      setTimeout(() => button.classList.remove('is-done'), 2200);
    }
  } catch {
    toast(`${strings.toast.copyFailed} ${email}`);
  }
}

/* ── Desk mat color ── */
const MATS = ['green', 'graphite', 'blue', 'clay'] as const;
const MAT_COLORS: Record<string, string> = { green: '#2d6b4d', graphite: '#2a2c30', blue: '#1f4e86', clay: '#a9553a' };

export function setMat(id: string, announce = true) {
  if (!MATS.includes(id as (typeof MATS)[number])) return;
  document.documentElement.dataset.mat = id;
  try {
    localStorage.setItem('mat', id);
  } catch {}
  document.querySelectorAll<HTMLElement>('[data-mat-set]').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.matSet === id)),
  );
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', MAT_COLORS[id]!);
  if (announce) toast(`${strings.toast.mat} ${strings.mats[id]}`);
}

export function cycleMat() {
  const cur = document.documentElement.dataset.mat || 'green';
  const next = MATS[(MATS.indexOf(cur as (typeof MATS)[number]) + 1) % MATS.length]!;
  setMat(next);
}

export function initMat() {
  const cur = document.documentElement.dataset.mat || 'green';
  setMat(cur, false);
  document.querySelectorAll<HTMLElement>('[data-mat-set]').forEach((b) =>
    b.addEventListener('click', () => setMat(b.dataset.matSet!)),
  );
}

/* ── Language ── */
export function rememberLang(lang: string) {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  try {
    localStorage.setItem('lang', lang);
  } catch {}
}

export function switchLang(lang: string) {
  rememberLang(lang);
  const hash = location.hash.startsWith('#project-') ? '' : location.hash;
  location.href = `/${lang}/${hash}`;
}

export function initLangSwitch() {
  document.querySelectorAll<HTMLAnchorElement>('[data-lang-switch]').forEach((a) =>
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // new tab etc.: let it be
      e.preventDefault();
      switchLang(a.dataset.langSwitch!);
    }),
  );
}

/** Show "Ctrl K" instead of "⌘K" outside Apple devices. */
export function initModKeys() {
  if (isMac) return;
  document.querySelectorAll('[data-mod-k]').forEach((k) => (k.textContent = 'Ctrl K'));
  strings.mascot = strings.mascot?.map((l) => l.replace('⌘K', 'Ctrl+K'));
}

/** Smooth-scroll to an in-page anchor without a jump. */
export function goTo(hash: string) {
  const target = document.querySelector(hash);
  if (!target) return;
  target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', hash === '#top' ? location.pathname : hash);
}

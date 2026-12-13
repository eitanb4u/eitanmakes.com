/** Work section: filter (FLIP), 3D tilt, project sheets with deep links. */
import { reducedMotion } from './spring';
import { closeDialog, cssVar, wireDialog } from './ui';
import { overlayScrollbar, type OverlayScrollbar } from './scrollbar';

export function initFilters() {
  const bar = document.querySelector<HTMLElement>('[data-filters]');
  const grid = document.querySelector<HTMLElement>('[data-work-grid]');
  if (!bar || !grid) return;
  const thumb = bar.querySelector<HTMLElement>('[data-seg-thumb]')!;
  const buttons = [...bar.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const cards = [...grid.querySelectorAll<HTMLElement>('.work-card')];

  const moveThumb = (btn: HTMLElement, instant = false) => {
    if (instant) thumb.style.transition = 'none';
    thumb.style.left = `${btn.offsetLeft}px`;
    thumb.style.width = `${btn.offsetWidth}px`;
    if (instant) {
      void thumb.offsetWidth;
      thumb.style.transition = '';
    }
  };
  const current = () => buttons.find((b) => b.getAttribute('aria-pressed') === 'true') ?? buttons[0]!;
  moveThumb(current(), true);
  document.fonts?.ready.then(() => moveThumb(current(), true));
  window.addEventListener('resize', () => moveThumb(current(), true));

  buttons.forEach((btn) =>
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-pressed') === 'true') return;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      moveThumb(btn);
      apply(btn.dataset.filter!);
    }),
  );

  function apply(kind: string) {
    const easing = cssVar('--spring') || 'ease-out';
    const first = new Map(cards.filter((c) => !c.hidden).map((c) => [c, c.getBoundingClientRect()]));
    cards.forEach((c) => (c.hidden = !(kind === 'all' || c.dataset.kind === kind)));
    if (reducedMotion()) return;
    cards.forEach((c, i) => {
      if (c.hidden) return;
      const last = c.getBoundingClientRect();
      const f = first.get(c);
      if (f) {
        const dx = f.left - last.left;
        const dy = f.top - last.top;
        if (Math.abs(dx) + Math.abs(dy) < 1) return;
        c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 620, easing });
      } else {
        c.animate(
          [
            { opacity: 0, transform: 'translateY(24px) scale(0.94)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 620, easing, delay: i * 50, fill: 'backwards' },
        );
      }
    });
  }
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Gentle 3D tilt + moving glare (solid drawing), mouse only. */
export function initTilt() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
    const max = el.classList.contains('portrait') ? 7 : 5;
    const glare = el.querySelector<HTMLElement>('.glare');
    let raf = 0;
    let rect: DOMRect | null = null;
    let cx = 0;
    let cy = 0;
    // Measure once per hover, not on every mouse move.
    el.addEventListener('pointerenter', () => (rect = el.getBoundingClientRect()));
    addEventListener('scroll', () => (rect = null), { passive: true });
    el.addEventListener('pointermove', (e) => {
      if (reducedMotion()) return;
      cx = e.clientX;
      cy = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = (rect ??= el.getBoundingClientRect());
        const px = clamp01((cx - r.left) / r.width);
        const py = clamp01((cy - r.top) / r.height);
        el.classList.add('is-tilting');
        el.style.setProperty('--ry', `${((px - 0.5) * max * 2).toFixed(2)}deg`);
        el.style.setProperty('--rx', `${(-(py - 0.5) * max * 2).toFixed(2)}deg`);
        if (glare) {
          glare.style.setProperty('--gx', `${(px * r.width).toFixed(0)}px`);
          glare.style.setProperty('--gy', `${(py * r.height).toFixed(0)}px`);
        }
      });
    });
    const reset = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      rect = null;
      el.classList.remove('is-tilting', 'is-pressed');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    };
    el.addEventListener('pointerleave', reset);
    el.addEventListener('pointerdown', () => el.classList.add('is-pressed'));
    el.addEventListener('pointerup', () => el.classList.remove('is-pressed'));
  });
}

/** Project sheets: grow out of the card you clicked (staging + anticipation). */
export function initSheets() {
  const sheets = new Map<string, HTMLDialogElement>();
  const bars = new Map<HTMLDialogElement, OverlayScrollbar>();
  document.querySelectorAll<HTMLDialogElement>('[data-sheet]').forEach((d) => {
    sheets.set(d.id.replace('project-', ''), d);
    // Inset keeps the bar inside the card's rounded corners.
    bars.set(d, overlayScrollbar(d.querySelector<HTMLElement>('.sheet-card')!, 26));
    const onClose = () => {
      if (location.hash === `#${d.id}`) history.replaceState(null, '', location.pathname + location.search);
    };
    wireDialog(d, onClose);
    d.querySelector('[data-sheet-close]')?.addEventListener('click', () => closeDialog(d, onClose));
  });
  if (!sheets.size) return;

  function open(slug: string, origin?: HTMLElement | null) {
    const dlg = sheets.get(slug);
    if (!dlg || dlg.open) return;
    const show = () => {
      const bar = bars.get(dlg);
      bar?.hush(reducedMotion() ? 0 : 520);
      dlg.showModal();
      const card = dlg.querySelector<HTMLElement>('.sheet-card')!;
      card.scrollTop = 0;
      const box = dlg.getBoundingClientRect();
      if (origin) {
        const o = origin.getBoundingClientRect();
        card.style.setProperty('--ox', `${o.left + o.width / 2 - box.left}px`);
        card.style.setProperty('--oy', `${o.top + o.height / 2 - box.top}px`);
      } else {
        card.style.removeProperty('--ox');
        card.style.removeProperty('--oy');
      }
      history.replaceState(null, '', `#project-${slug}`);
      // Once the card has grown in, flash the scrollbar: "there's more below".
      bar?.refresh();
      setTimeout(() => dlg.open && bar?.flash(), reducedMotion() ? 0 : 560);
    };
    const card = origin?.closest<HTMLElement>('.work-card');
    if (card && !reducedMotion()) {
      // anticipation: the card presses down, then the sheet grows out of it
      card.classList.add('is-pressed');
      setTimeout(() => {
        card.classList.remove('is-pressed');
        show();
      }, 110);
    } else show();
  }

  document.addEventListener('click', (e) => {
    const trigger = (e.target as HTMLElement).closest<HTMLElement>('[data-open-project]');
    if (!trigger) return;
    open(trigger.dataset.openProject!, trigger.closest('.work-card') ?? trigger);
  });
  document.addEventListener('project:open', (e) => {
    const slug = (e as CustomEvent<string>).detail;
    // Grow from the card only if it's on screen; otherwise open from the center.
    const card = document.querySelector<HTMLElement>(`.work-card [data-open-project="${CSS.escape(slug)}"]`)?.closest<HTMLElement>('.work-card');
    const r = card && !card.hidden ? card.getBoundingClientRect() : null;
    const onScreen = r && r.bottom > 0 && r.top < innerHeight;
    open(slug, onScreen ? card : null);
  });

  const fromHash = () => {
    const m = location.hash.match(/^#project-([\w-]+)$/);
    if (m && sheets.has(m[1]!)) open(m[1]!);
  };
  fromHash();
  window.addEventListener('hashchange', fromHash);
}

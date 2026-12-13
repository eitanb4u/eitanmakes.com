/** ⌘K / Ctrl+K / "/" command menu. */
import { closeDialog, copyEmail, cycleMat, goTo, switchLang, wireDialog } from './ui';
import { overlayScrollbar } from './scrollbar';

export function initPalette() {
  const dlg = document.querySelector<HTMLDialogElement>('[data-palette]');
  if (!dlg) return;
  const input = dlg.querySelector<HTMLInputElement>('[data-palette-input]')!;
  const items = [...dlg.querySelectorAll<HTMLElement>('[data-palette-item]')];
  const groups = [...dlg.querySelectorAll<HTMLElement>('[data-palette-group]')];
  const empty = dlg.querySelector<HTMLElement>('[data-palette-empty]')!;
  const bar = overlayScrollbar(dlg.querySelector<HTMLElement>('[data-palette-list]')!, 8);
  const desktop = matchMedia('(min-width: 1024px)');
  let visible: HTMLElement[] = [];
  let active = -1;

  function setActive(i: number) {
    items.forEach((x) => x.setAttribute('aria-selected', 'false'));
    active = visible.length ? (i + visible.length) % visible.length : -1;
    const el = visible[active];
    if (el) {
      el.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', el.id);
      el.scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
  }

  function filter() {
    const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    visible = [];
    for (const it of items) {
      const allowed = !it.hasAttribute('data-desktop-only') || desktop.matches;
      const hit = terms.every((t) => (it.dataset.keywords || '').includes(t));
      it.hidden = !(allowed && hit);
      if (!it.hidden) visible.push(it);
    }
    groups.forEach((g) => (g.hidden = !g.querySelector('[data-palette-item]:not([hidden])')));
    empty.hidden = visible.length > 0;
    setActive(0);
    bar.refresh();
  }

  function open() {
    if (dlg!.open) return;
    input.value = '';
    filter();
    dlg!.showModal();
    bar.refresh();
    // On touch screens don't pop the keyboard over the list; tapping the field still types.
    if (matchMedia('(pointer: fine)').matches) input.focus();
    else dlg!.focus();
  }

  function close(after?: () => void) {
    closeDialog(dlg!, after);
  }

  function run(el: HTMLElement | undefined) {
    if (!el) return;
    const { href, action } = el.dataset;
    const external = el.hasAttribute('data-external');
    if (href && external) window.open(href, '_blank', 'noopener,noreferrer'); // inside the click: not blocked
    close(() => {
      if (href && !external) {
        if (href.startsWith('#')) goTo(href);
        else location.href = href; // mailto:
      }
      if (!action) return;
      if (action.startsWith('project:')) document.dispatchEvent(new CustomEvent('project:open', { detail: action.slice(8) }));
      else if (action.startsWith('lang:')) switchLang(action.slice(5));
      else if (action === 'copy-email') copyEmail();
      else if (action === 'tidy') document.dispatchEvent(new Event('desk:tidy'));
      else if (action === 'mat') cycleMat();
      else if (action === 'book') document.dispatchEvent(new Event('book:open'));
    });
  }

  input.addEventListener('input', filter);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(active + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(active - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(visible[active]);
    }
  });
  items.forEach((it) => {
    it.addEventListener('mousemove', () => {
      const i = visible.indexOf(it);
      if (i !== active) setActive(i);
    });
    it.addEventListener('click', () => run(it));
  });

  wireDialog(dlg);

  document.querySelectorAll('[data-palette-open]').forEach((b) => b.addEventListener('click', open));
  document.addEventListener('keydown', (e) => {
    const typing = (e.target as HTMLElement).closest?.('input, textarea, [contenteditable="true"]');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dlg.open) close();
      else open();
    } else if (e.key === '/' && !typing && !dlg.open && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      open();
    }
  });
}

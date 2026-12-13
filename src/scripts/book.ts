/**
 * "Book a call": opens the Booking app's live calendar in a sheet, without leaving the site.
 * - embed.js loads on first intent (hover / focus / tap), so it costs nothing until then.
 * - #book in the URL opens it, so eitanmakes.com/#book is a shareable link.
 * - Shows "Next free: …" under the Book buttons from the same server.
 * - If the booking server can't be reached, the buttons go back to being plain links.
 */
import { reducedMotion } from './spring';
import { closeDialog, strings, toast, wireDialog } from './ui';

const TYPE = 'project-call';

export function initBooking() {
  const dlg = document.querySelector<HTMLDialogElement>('[data-book-sheet]');
  if (!dlg) return; // no booking app configured: buttons are mailto links
  const api = dlg.dataset.api!;
  const slot = dlg.querySelector<HTMLElement>('[data-book-slot]')!;
  const fail = dlg.querySelector<HTMLElement>('[data-book-fail]')!;
  const foot = dlg.querySelector<HTMLElement>('[data-book-foot]')!;
  const card = dlg.querySelector<HTMLElement>('.sheet-card')!;
  const t = strings.booking;

  /* ── Load the calendar once ── */
  let loading: Promise<void> | null = null;
  const load = () =>
    (loading ??= new Promise<void>((resolve, reject) => {
      if (customElements.get('eb-booking')) return resolve();
      const s = document.createElement('script');
      s.src = `${api}/embed.js`;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        loading = null; // allow a retry next time
        s.remove();
        reject(new Error('embed.js failed'));
      };
      document.head.append(s);
    }));

  let widget: HTMLElement | null = null;
  let mountedAt = 0;
  let finished = false; // a booking was made or changed in this panel
  /**
   * Keep the panel as it was if you just closed it by accident (half-filled form stays).
   * Start fresh after a booking or change, after an error, or once its free times may be out of date.
   */
  const stale = () =>
    !widget ||
    finished ||
    Date.now() - mountedAt > 3 * 60_000 ||
    !!widget.shadowRoot?.querySelector('[data-act="retry"]');
  const mount = () => {
    if (!stale()) return;
    finished = false;
    mountedAt = Date.now();
    widget = document.createElement('eb-booking');
    widget.setAttribute('api', api);
    widget.setAttribute('lang', dlg.dataset.lang || 'en');
    widget.setAttribute('type', TYPE);
    if (dlg.dataset.photo) widget.setAttribute('photo', dlg.dataset.photo);
    slot.replaceChildren(widget);
  };

  /* ── Open / close ── */
  const onClose = () => {
    if (location.hash === '#book') history.replaceState(null, '', location.pathname + location.search);
  };
  wireDialog(dlg, onClose);
  dlg.querySelector('[data-book-close]')?.addEventListener('click', () => closeDialog(dlg, onClose));

  function open(origin?: HTMLElement | null) {
    if (dlg!.open) return;
    dlg!.showModal();
    card.scrollTop = 0;
    const box = dlg!.getBoundingClientRect();
    if (origin) {
      const o = origin.getBoundingClientRect();
      card.style.setProperty('--ox', `${o.left + o.width / 2 - box.left}px`);
      card.style.setProperty('--oy', `${o.top + o.height / 2 - box.top}px`);
    } else {
      card.style.removeProperty('--ox');
      card.style.removeProperty('--oy');
    }
    if (location.hash !== '#book') history.replaceState(null, '', '#book');
    fail.hidden = true;
    slot.hidden = foot.hidden = false;
    load().then(mount, () => {
      slot.hidden = foot.hidden = true;
      fail.hidden = false;
    });
  }

  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-book]');
    // Let ctrl/⌘/middle-click open the booking page in a new tab as usual.
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open(a);
  });
  document.addEventListener('book:open', () => open(null));

  // Warm up on intent, so the calendar is usually ready the moment the sheet opens.
  const warm = (e: Event) => {
    if ((e.target as HTMLElement).closest?.('[data-book]')) void load().catch(() => {});
  };
  document.addEventListener('pointerover', warm, { passive: true });
  document.addEventListener('focusin', warm);
  document.addEventListener('touchstart', warm, { passive: true });

  // Booked: a thank-you here too (the sheet keeps showing the confirmation).
  dlg.addEventListener('eb-booked', (e) => {
    finished = true;
    toast((e as CustomEvent<{ invited?: boolean }>).detail?.invited ? t.booked : t.bookedNoInvite);
    void nextFree(true);
  });
  // Moved or cancelled from the panel.
  dlg.addEventListener('eb-changed', () => {
    finished = true;
    void nextFree(true);
  });
  // Back from another tab (maybe you changed a booking there): refresh "Next free", at most twice a minute.
  let lastCheck = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || Date.now() - lastCheck < 30_000) return;
    lastCheck = Date.now();
    void nextFree(true);
  });

  const fromHash = () => location.hash === '#book' && open(null);
  fromHash();
  addEventListener('hashchange', fromHash);

  void nextFree();

  /* ── "Next free: Tomorrow 10:00" under the Book buttons ── */
  async function nextFree(fresh = false) {
    const els = [...document.querySelectorAll<HTMLElement>('[data-next-free]')];
    if (!els.length) return;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      // fresh: skip the browser's 60-second copy, the times just changed.
      const r = await fetch(`${api}/api/public/next?type=${TYPE}`, { signal: ctrl.signal, cache: fresh ? 'no-store' : 'default' });
      clearTimeout(timer);
      if (!r.ok) throw new Error(String(r.status));
      const { start } = (await r.json()) as { start: number | null };
      if (!start) {
        els.forEach((el) => (el.hidden = true)); // paused or fully booked: say nothing
        return;
      }
      const text = `${t.nextFree}: ${when(start)}`;
      for (const el of els) {
        el.innerHTML = '<span class="next-dot" aria-hidden="true"></span>';
        el.append(text);
        if (el.hidden && !reducedMotion()) el.classList.add('is-in');
        el.hidden = false;
      }
    } catch {
      /* the server is unreachable: leave the buttons as they are */
    }
  }

  /** "Today 14:00", "Tomorrow 10:00" or "Mon 10:00", in the visitor's own time zone. */
  function when(ms: number) {
    const locale = strings.locale || undefined;
    const key = (d: Date) => d.toLocaleDateString('en-CA');
    const d = new Date(ms);
    const now = new Date();
    const tmr = new Date(now);
    tmr.setDate(now.getDate() + 1);
    const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
    const day =
      key(d) === key(now)
        ? t.today
        : key(d) === key(tmr)
          ? t.tomorrow
          : new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(d);
    return `${day}, ${time}`;
  }
}

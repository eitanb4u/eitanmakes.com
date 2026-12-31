import { initDesk } from './desk';
import { initCat } from './cat';
import { initPalette } from './palette';
import { initBooking } from './book';
import { initFilters, initSheets, initTilt } from './work';
import { initViz } from './sorty';
import { initVideos } from './videos';
import { copyEmail, initLangSwitch, initMat, initModKeys, strings, toast } from './ui';

/* Each feature is isolated: one failing never takes the page down. */
const safe = (fn: () => void) => {
  try {
    fn();
  } catch (err) {
    console.error(err);
  }
};

/* ── Nav: scrolled state + active section pill ── */
function initNav() {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  if (!nav) return;
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 24);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  const pill = nav.querySelector<HTMLElement>('[data-nav-pill]');
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('[data-nav-link]')];
  if (!pill || !links.length || !('IntersectionObserver' in window)) return;
  let current = '';
  const setActive = (id: string) => {
    current = id;
    const link = links.find((l) => l.dataset.navLink === id);
    links.forEach((l) => (l === link ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
    if (!link) return pill.classList.remove('is-on');
    pill.style.left = `${link.offsetLeft}px`;
    pill.style.width = `${link.offsetWidth}px`;
    pill.classList.add('is-on');
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(e.target.id === 'top' ? '' : e.target.id);
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  ['top', ...links.map((l) => l.dataset.navLink!)].forEach((id) => {
    const s = document.getElementById(id);
    if (s) io.observe(s);
  });
  document.fonts?.ready.then(() => current && setActive(current));
  addEventListener('resize', () => current && setActive(current));
}

/* ── Pause looping animations in sections that are off screen ── */
function initPauseOffscreen() {
  const zones = [...document.querySelectorAll<HTMLElement>('[data-desk], .phone')];
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) e.target.classList.toggle('is-paused', !e.isIntersecting);
    },
    { rootMargin: '80px 0px' },
  );
  zones.forEach((z) => io.observe(z));
}

/* ── Scroll reveal ── */
function initReveal() {
  const els = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
  if (!('IntersectionObserver' in window)) return els.forEach((e) => e.classList.add('is-in'));
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  els.forEach((e) => io.observe(e));
}

/* ── Live clock in Israel ── */
function initClock() {
  const h = document.querySelector('[data-clock-h]');
  const m = document.querySelector('[data-clock-m]');
  const sr = document.querySelector('[data-clock-sr]');
  if (!h || !m) return;
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: strings.timeZone || 'Asia/Jerusalem',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const tick = () => {
    const parts = fmt.formatToParts(new Date());
    const hh = parts.find((p) => p.type === 'hour')?.value ?? '--';
    const mm = parts.find((p) => p.type === 'minute')?.value ?? '--';
    h.textContent = hh;
    m.textContent = mm;
    if (sr) sr.textContent = `${hh}:${mm}`;
  };
  tick();
  setInterval(tick, 5000);
}

/* ── Copy buttons ── */
function initCopy() {
  document.querySelectorAll<HTMLElement>('[data-copy-email]').forEach((b) =>
    b.addEventListener('click', () => copyEmail(b)),
  );
}

/* ── Contact form → emails Eitan from the page. Without the booking system's address it opens an email draft instead. ── */
function initForm() {
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  const done = document.querySelector<HTMLElement>('[data-form-sent]');
  const problem = form?.querySelector<HTMLElement>('[data-form-fail]');
  if (!form || !done || !problem) return;
  const button = form.querySelector<HTMLButtonElement>('[type=submit]')!;
  const label = button.querySelector<HTMLElement>('[data-send-label]')!;
  const send = label.textContent;
  let busy = false;
  const fail = (name: string, msg: string) => {
    const field = form.elements.namedItem(name) as HTMLInputElement;
    const wrap = field.closest('.field')!;
    wrap.classList.add('has-error');
    wrap.classList.remove('shake');
    void (wrap as HTMLElement).offsetWidth;
    wrap.classList.add('shake');
    wrap.querySelector('.field-error')!.textContent = msg;
    return field;
  };
  form.addEventListener('input', (e) => {
    const wrap = (e.target as HTMLElement).closest('.field');
    if (!wrap) return;
    wrap.classList.remove('has-error');
    const err = wrap.querySelector('.field-error');
    if (err) err.textContent = '';
  });
  const setBusy = (on: boolean) => {
    busy = on;
    button.setAttribute('aria-disabled', String(on));
    label.textContent = on ? form.dataset.sending! : send;
  };
  const showProblem = (text: string) => {
    problem.querySelector('span')!.textContent = text;
    problem.hidden = false;
  };
  document.querySelector('[data-form-again]')?.addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    (form.elements.namedItem('message') as HTMLElement).focus();
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    problem.hidden = true;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const message = String(data.get('message') || '').trim();
    let first: HTMLElement | null = null;
    // Be liberal in what we accept: name is optional, email only needs to look like one.
    if (!email) first = fail('email', form.dataset.errNoEmail!);
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) first = fail('email', form.dataset.errEmail!);
    if (!message) {
      const field = fail('message', form.dataset.errMessage!);
      first = first ?? field; // both are marked, the first one gets the cursor
    }
    if (first) return first.focus();

    if (form.dataset.api) {
      setBusy(true);
      try {
        const r = await fetch(`${form.dataset.api}/api/public/contact`, {
          method: 'POST',
          credentials: 'omit',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name, email, message, website: data.get('website'), lang: document.documentElement.lang }),
          signal: AbortSignal.timeout(20_000),
        });
        if (r.ok) {
          (form.elements.namedItem('message') as HTMLTextAreaElement).value = '';
          form.hidden = true;
          done.hidden = false;
          done.focus({ preventScroll: true });
          done.scrollIntoView({ block: 'nearest' });
        } else if (r.status === 400) fail('email', form.dataset.errEmail!).focus();
        else showProblem(r.status === 429 ? form.dataset.errTooMany! : form.dataset.errFailed!);
      } catch {
        showProblem(form.dataset.errFailed!); // offline, or no answer. What they wrote stays in the form.
      }
      return setBusy(false);
    }

    const subject = `${form.dataset.subject} ${name || email || ''}`.trim();
    const body = `${message}\n\n— ${[name, email].filter(Boolean).join(' · ')}`;
    toast(form.dataset.opening || '…');
    location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}

safe(initModKeys);
safe(initMat);
safe(initLangSwitch);
safe(initNav);
safe(initReveal);
safe(initPauseOffscreen);
safe(initDesk);
safe(initCat);
safe(initClock);
safe(initFilters);
safe(initTilt);
safe(initSheets);
safe(initViz);
safe(initPalette);
safe(initBooking);
safe(initVideos);
safe(initCopy);
safe(initForm);


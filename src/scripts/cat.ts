/**
 * Bug, the desk cat. On desktop he lives his own life on the desk:
 *  - wanders between cards, tail flicking, legs in diagonal pairs (walk cycle)
 *  - sizes a card up, taps it once or twice, crouches (anticipation) and shoves it;
 *    the card wobbles away and slowly slides back home (desk.ts handles the card)
 *  - looks at you like nothing happened (staging), then picks something else
 *  - naps when nobody has touched the page for a while; any movement wakes him
 *  - you can pick him up by the scruff, he dangles, and lands with a squash
 * On phones (and with reduced motion) he just sits on the profile card and blinks.
 */
import { animate, clamp, reducedMotion } from './spring';
import { strings } from './ui';

const FEET = 70 / 80; // where his paws touch the desk, as a share of his height
const PUSHABLE: Record<string, number> = {
  widget: 3,
  tools: 3,
  sticky: 2,
  app: 2,
  'polaroid-0': 1,
  'polaroid-1': 1,
  'polaroid-2': 1,
  'polaroid-3': 1,
};
const NAP_AFTER = 30000;

type Box = { l: number; t: number; r: number; b: number };

export function initCat() {
  const el = document.querySelector<HTMLElement>('[data-cat]');
  const desk = document.querySelector<HTMLElement>('[data-desk]');
  if (!el || !desk) return;
  const cat: HTMLElement = el;
  const deskEl: HTMLElement = desk;
  const stage = cat.parentElement as HTMLElement;
  const btn = cat.querySelector<HTMLButtonElement>('[data-cat-btn]')!;
  const pose = cat.querySelector<HTMLElement>('[data-cat-pose]')!;
  const paw = cat.querySelector<SVGGElement>('[data-cat-paw]')!;
  const eyes = cat.querySelector<SVGGElement>('[data-cat-eyes]')!;
  const bubble = cat.querySelector<HTMLElement>('[data-cat-bubble]')!;
  const lines = strings.mascot?.length ? strings.mascot : ['Meow.'];
  const wide = matchMedia('(min-width: 1024px)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const rtl = document.documentElement.dir === 'rtl';

  let x = 0; // paws, in stage pixels
  let y = 0;
  let w = 96;
  let h = 77;
  let facing = 1; // 1 → right, -1 → left
  let gen = 0; // bump to cancel whatever he's doing
  let mode: 'off' | 'roam' | 'static' = 'off';
  let entered = false;
  let napping = false;
  let held = false;
  let lastPush = '';
  let lastActivity = performance.now();
  let line = 0;
  let hideTimer = 0;

  /* ── Geometry ── */
  const measure = () => {
    w = cat.offsetWidth || 96;
    h = cat.offsetHeight || 77;
  };
  const place = () => {
    cat.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px, ${(y - h * FEET).toFixed(1)}px, 0)`;
  };
  const face = (dir: number) => {
    if (dir === facing) return;
    facing = dir;
    cat.classList.toggle('is-left', dir < 0);
  };
  const bounds = () => ({
    minX: w / 2 + 6,
    maxX: stage.clientWidth - w / 2 - 6,
    minY: h * FEET + 6,
    maxY: stage.clientHeight - 74, // stay clear of "Tidy up" and the scroll cue
  });
  const rel = (node: Element): Box => {
    const s = stage.getBoundingClientRect();
    const r = node.getBoundingClientRect();
    return { l: r.left - s.left, t: r.top - s.top, r: r.right - s.left, b: r.bottom - s.top };
  };
  const card = (id: string) => deskEl.querySelector<HTMLElement>(`.desk-item[data-item="${id}"]`);

  /* ── Timing that can be cancelled ── */
  const wait = (ms: number, g: number) => new Promise<boolean>((done) => setTimeout(() => done(g === gen), ms));
  const cancel = () => {
    gen++;
    cat.classList.remove('is-walking', 'is-crouch', 'is-look');
  };

  /* ── Speech ── */
  const say = (text: string, ms = 2600) => {
    bubble.textContent = text;
    bubble.classList.add('is-on');
    clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => bubble.classList.remove('is-on'), ms);
  };

  /* ── Little body animations (Web Animations, run on the GPU-friendly pose layer) ── */
  const hop = () => {
    if (reducedMotion()) return;
    pose.animate(
      [
        { transform: 'translateY(0) scale(1, 1)' },
        { transform: 'translateY(0) scale(1.14, 0.84)', offset: 0.16 },
        { transform: 'translateY(-20px) scale(0.9, 1.12)', offset: 0.42 },
        { transform: 'translateY(0) scale(1.1, 0.9)', offset: 0.68 },
        { transform: 'translateY(0) scale(0.98, 1.02)', offset: 0.84 },
        { transform: 'translateY(0) scale(1, 1)' },
      ],
      { duration: 700, easing: 'cubic-bezier(.3,.7,.4,1)' },
    );
  };
  const land = () =>
    pose.animate(
      [
        { transform: 'scale(1, 1)' },
        { transform: 'scale(1.14, 0.84)', offset: 0.35 },
        { transform: 'scale(0.97, 1.03)', offset: 0.7 },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 420, easing: 'ease-out' },
    );
  const tap = (big = false) =>
    paw.animate(
      [
        { rotate: '0deg' },
        { rotate: big ? '-88deg' : '-70deg', offset: 0.42 },
        { rotate: big ? '-88deg' : '-70deg', offset: 0.6 },
        { rotate: '0deg' },
      ],
      { duration: big ? 460 : 380, easing: 'cubic-bezier(.3,.7,.4,1)' },
    );
  const lunge = () =>
    pose.animate(
      [
        { transform: 'translateX(0) scale(1, 1)' },
        { transform: 'translateX(5px) scale(1.05, 0.95)', offset: 0.32 },
        { transform: 'translateX(0) scale(1, 1)' },
      ],
      { duration: 460, easing: 'cubic-bezier(.3,.7,.4,1)' },
    );
  const stretch = () =>
    pose.animate(
      [
        { transform: 'scale(1, 1)' },
        { transform: 'scale(1.16, 0.88) translateY(2px)', offset: 0.45 },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 900, easing: 'ease-in-out' },
    );

  /* ── Walking ── */
  function walkTo(tx: number, ty: number, g: number): Promise<boolean> {
    const b = bounds();
    tx = clamp(tx, b.minX, b.maxX);
    ty = clamp(ty, b.minY, b.maxY);
    return new Promise((done) => {
      if (Math.hypot(tx - x, ty - y) < 2) return done(g === gen);
      cat.classList.add('is-walking');
      const speed = 125 * (w / 96); // a brisk trot, in px per second, scaled with the desk
      animate((dt) => {
        if (g !== gen) {
          cat.classList.remove('is-walking');
          done(false);
          return false;
        }
        const dx = tx - x;
        const dy = ty - y;
        const d = Math.hypot(dx, dy);
        if (Math.abs(dx) > 3) face(dx > 0 ? 1 : -1);
        const step = speed * dt;
        if (d <= step) {
          x = tx;
          y = ty;
          place();
          cat.classList.remove('is-walking');
          done(true);
          return false;
        }
        x += (dx / d) * step;
        y += (dy / d) * step;
        place();
        return true;
      });
    });
  }

  /* ── Choosing what to do ── */
  function pickCard(): HTMLElement | null {
    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    const pool: [HTMLElement, number][] = [];
    for (const [id, weight] of Object.entries(PUSHABLE)) {
      const c = card(id);
      if (!c || c.hidden || id === lastPush || c.classList.contains('is-dragging')) continue;
      const r = rel(c);
      if (r.l < 0 || r.r > sw || r.t < 0 || r.b > sh) continue; // only cards fully on the desk
      pool.push([c, weight]);
    }
    let roll = Math.random() * pool.reduce((s, [, wgt]) => s + wgt, 0);
    for (const [c, wgt] of pool) if ((roll -= wgt) <= 0) return c;
    return null;
  }

  // A spot to wander to: not too far, and not covering the profile or the call-to-action.
  function freeSpot(from = x, reach = 460): [number, number] {
    const b = bounds();
    const avoid = ['profile', 'cta'].map(card).filter((c): c is HTMLElement => !!c).map(rel);
    for (let i = 0; i < 16; i++) {
      const px = clamp(from + (Math.random() - 0.5) * 2 * reach, b.minX, b.maxX);
      const py = b.minY + Math.random() * (b.maxY - b.minY);
      const me = { l: px - w / 2, r: px + w / 2, t: py - h * FEET, b: py + h * (1 - FEET) };
      const clear = avoid.every((a) => me.r < a.l - 8 || me.l > a.r + 8 || me.b < a.t - 8 || me.t > a.b + 8);
      if (clear && Math.hypot(px - x, py - y) > w * 0.8) return [px, py];
    }
    return [x, y];
  }

  const nudge = (c: HTMLElement, dx: number, hold: number) =>
    document.dispatchEvent(new CustomEvent('desk:nudge', { detail: { id: c.dataset.item, dx, hold } }));

  async function push(target: HTMLElement, g: number) {
    const r = rel(target);
    const dir = x < (r.l + r.r) / 2 ? 1 : -1; // push it away from where he's coming from
    const edge = dir > 0 ? r.l : r.r;
    const tx = edge - dir * w * 0.36;
    const ty = clamp(r.t + (r.b - r.t) * 0.6 + h * 0.12, r.t + h * 0.4, r.b + h * 0.08);
    if (!(await walkTo(tx, ty, g))) return;
    face(dir);
    if (!(await wait(380 + Math.random() * 520, g))) return; // sizes it up

    const taps = Math.random() < 0.6 ? 2 : 1;
    for (let i = 0; i < taps; i++) {
      tap();
      setTimeout(() => g === gen && nudge(target, dir * 5, 1400), 160);
      if (!(await wait(480 + Math.random() * 300, g))) return;
    }

    cat.classList.add('is-crouch'); // wind-up
    const ok = await wait(220, g);
    cat.classList.remove('is-crouch');
    if (!ok) return;
    lunge();
    tap(true);
    setTimeout(() => g === gen && nudge(target, dir * (28 + Math.random() * 16), 2600 + Math.random() * 1400), 150);
    lastPush = target.dataset.item || '';
    if (!(await wait(650, g))) return;

    // "Wasn't me."
    cat.classList.add('is-look');
    eyes.style.transform = '';
    if (Math.random() < 0.22) say(lines[1] || lines[0]!, 2200);
    await wait(1200, g);
    cat.classList.remove('is-look');
  }

  async function life(g: number) {
    while (g === gen && !paused()) {
      if (performance.now() - lastActivity > NAP_AFTER) {
        napping = true;
        cat.classList.add('is-napping');
        return; // wake() starts a new life
      }
      if (!(await wait(1700 + Math.random() * 3000, g))) return;
      const target = Math.random() < 0.62 ? pickCard() : null;
      if (target) await push(target, g);
      else {
        const [tx, ty] = freeSpot();
        await walkTo(tx, ty, g);
      }
    }
  }

  function wake(quiet = false) {
    if (!napping) return;
    napping = false;
    cat.classList.remove('is-napping');
    if (quiet || mode !== 'roam' || paused()) return;
    stretch();
    const g = ++gen;
    void wait(900, g).then((ok) => {
      if (ok) void life(g);
    });
  }

  /* ── Start / stop with the layout, visibility and motion settings ── */
  const paused = () => document.hidden || deskEl.classList.contains('is-paused');

  function enter() {
    measure();
    const b = bounds();
    y = clamp(stage.clientHeight * 0.74, b.minY, b.maxY);
    x = rtl ? stage.clientWidth + w : -w; // walks in from the side text starts on
    face(rtl ? -1 : 1);
    place();
    cat.classList.add('is-ready');
    entered = true;
    const g = ++gen;
    // First stop: a short stroll in from the edge.
    const b0 = bounds();
    const [tx, ty] = freeSpot(rtl ? b0.maxX - 200 : b0.minX + 200, 170);
    void walkTo(tx, ty, g).then(async (ok) => {
      if (!ok) return;
      try {
        if (!sessionStorage.getItem('cat-hi')) {
          sessionStorage.setItem('cat-hi', '1');
          cat.classList.add('is-look');
          say(lines[0]!, 3000);
          line = 1;
          await wait(1400, g);
          cat.classList.remove('is-look');
        }
      } catch {}
      if (g === gen) void life(g);
    });
  }

  function start() {
    cancel();
    wake(true);
    const roam = wide.matches && !reducedMotion();
    if (!roam) {
      mode = 'static';
      cat.style.transform = '';
      cat.classList.remove('is-left');
      facing = 1;
      cat.classList.add('is-ready');
      return;
    }
    mode = 'roam';
    if (paused()) return;
    if (!entered) {
      // let the cards land first (staging), then he strolls in
      const g = gen;
      void wait(1500, g).then((ok) => ok && !paused() && enter());
      return;
    }
    measure();
    const b = bounds();
    x = clamp(x, b.minX, b.maxX);
    y = clamp(y, b.minY, b.maxY);
    place();
    const g = ++gen;
    void life(g);
  }

  wide.addEventListener('change', start);
  // He rests while the desk is scrolled away or the tab is hidden. React only when that
  // actually flips, not to every other class change on the desk.
  let wasPaused = paused();
  const onPauseChange = () => {
    const p = paused();
    if (p === wasPaused) return;
    wasPaused = p;
    if (mode !== 'roam') return;
    if (p) cancel();
    else start();
  };
  document.addEventListener('visibilitychange', onPauseChange);
  new MutationObserver(onPauseChange).observe(deskEl, { attributes: true, attributeFilter: ['class'] });

  let resizeRaf = 0;
  addEventListener('resize', () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      if (mode !== 'roam' || !entered) return;
      measure();
      const b = bounds();
      x = clamp(x, b.minX, b.maxX);
      y = clamp(y, b.minY, b.maxY);
      place();
    });
  });

  /* ── He notices you ── */
  let px = 0;
  let py = 0;
  let lookRaf = 0;
  const lookAtPointer = () => {
    lookRaf = 0;
    if (napping || paused()) return;
    const r = cat.getBoundingClientRect();
    if (!r.width) return;
    const hx = r.left + r.width * (facing > 0 ? 0.77 : 0.23);
    const hy = r.top + r.height * 0.43;
    const dx = px - hx;
    const dy = py - hy;
    const d = Math.hypot(dx, dy) || 1;
    const m = Math.min(1, d / 220) * 1.7;
    eyes.style.transform = `translate(${((dx / d) * m * facing).toFixed(2)}px, ${((dy / d) * m).toFixed(2)}px)`;
  };
  const activity = () => {
    lastActivity = performance.now();
    if (napping) wake();
  };
  addEventListener(
    'pointermove',
    (e) => {
      activity();
      if (e.pointerType === 'touch') return;
      px = e.clientX;
      py = e.clientY;
      if (!lookRaf) lookRaf = requestAnimationFrame(lookAtPointer);
    },
    { passive: true },
  );
  addEventListener('keydown', activity);
  addEventListener('scroll', activity, { passive: true });

  // Blinks (and the odd double blink)
  const blink = () => {
    cat.classList.add('is-blinking');
    setTimeout(() => cat.classList.remove('is-blinking'), 120);
  };
  const scheduleBlink = () =>
    setTimeout(() => {
      if (!napping && !paused() && !reducedMotion()) {
        blink();
        if (Math.random() < 0.25) setTimeout(blink, 220);
      }
      scheduleBlink();
    }, 2200 + Math.random() * 4000);
  scheduleBlink();

  /* ── Pick him up by the scruff / click to say hi ── */
  let suppressClick = false;
  btn.addEventListener('pointerdown', (e) => {
    if (mode !== 'roam' || e.button !== 0 || e.pointerType === 'touch' || !finePointer.matches) return;
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = x;
    const oy = y;
    let moved = false;
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      if (!moved) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
        moved = true;
        held = true;
        cancel();
        wake(true);
        cat.classList.add('is-held');
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {}
      }
      x = ox + ev.clientX - sx;
      y = oy + ev.clientY - sy;
      if (Math.abs(ev.movementX) > 1) face(ev.movementX > 0 ? 1 : -1);
      place();
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      if (!moved) return;
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 60);
      held = false;
      cat.classList.remove('is-held');
      const b = bounds();
      x = clamp(x, b.minX, b.maxX);
      y = clamp(y, b.minY, b.maxY);
      place();
      land();
      const g = ++gen;
      void wait(1400, g).then((ok) => {
      if (ok) void life(g);
    });
    };
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
  });
  btn.addEventListener('dragstart', (e) => e.preventDefault());

  btn.addEventListener('click', () => {
    if (suppressClick || held) return;
    activity();
    hop();
    say(lines[line % lines.length]!);
    line++;
  });

  start();
}

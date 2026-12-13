/**
 * The desk: every card is a physical object.
 *  - press  → anticipation (squash down a little)
 *  - lift   → scale up + deeper shadow (solid drawing in 3D)
 *  - drag   → tilts toward the motion (moving in arcs)
 *  - throw  → keeps momentum, wobbles and settles (follow-through, slow-out)
 *  - land   → squash & stretch
 * Positions are remembered per language; "Tidy up" springs everything home.
 */
import { Spring, animate, clamp, reducedMotion } from './spring';
import { strings, toast } from './ui';

interface Item {
  el: HTMLElement;
  id: string;
  order: number;
  x: Spring;
  y: Spring;
  r: Spring;
  s: Spring;
  q: Spring; // squash (+) / stretch (−)
  baseR: number;
  active: boolean;
  dragging: boolean;
  shadow: HTMLElement | null; // lift shadow
  /** Where a card goes back to after the cat nudges it, and the timer that sends it. */
  home: [number, number] | null;
  homeTimer: number;
  /** While dragging: the grabbed point (local, from the card's center) and where it sat at pickup.
   *  Rotation and scale then pivot around the cursor, so the card never slides out from under it. */
  pin: { gx: number; gy: number; mx: number; my: number } | null;
  lastT: string; // last written styles, so idle items cost nothing
  lastL: string;
}

interface Drag {
  it: Item;
  pointerId: number;
  sx: number;
  sy: number;
  ox: number;
  oy: number;
  lastX: number;
  lastY: number;
  lastT: number;
  vx: number;
  vy: number;
  started: boolean;
  b: { minX: number; maxX: number; minY: number; maxY: number };
}

export function initDesk() {
  const found = document.querySelector<HTMLElement>('[data-desk]');
  if (!found) return;
  const desk: HTMLElement = found;

  const wide = matchMedia('(min-width: 1024px)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const STORE = `desk:v1:${document.documentElement.lang}`;
  let k = 1;
  let z = 10;
  let enabled = false;
  let running = false;
  let drag: Drag | null = null;
  let suppressClick = false;

  const items: Item[] = [...desk.querySelectorAll<HTMLElement>('.desk-item')].map((el) => ({
    el,
    id: el.dataset.item || '',
    order: parseFloat(el.style.getPropertyValue('--i')) || 0,
    x: new Spring(0),
    y: new Spring(0),
    r: new Spring(0),
    s: new Spring(1),
    q: new Spring(0, 520, 16),
    baseR: parseFloat(el.style.getPropertyValue('--r')) || 0,
    active: false,
    dragging: false,
    shadow: null,
    home: null,
    homeTimer: 0,
    pin: null,
    lastT: '',
    lastL: '',
  }));

  // Each card gets a real shadow element on its own GPU layer:
  // fading it while you drag never forces the card itself to repaint.
  items.forEach((it) => {
    const sh = document.createElement('span');
    sh.className = 'lift-shadow';
    sh.setAttribute('aria-hidden', 'true');
    it.el.append(sh);
    it.shadow = sh;
  });

  // Links/images inside cards must not start a native drag.
  items.forEach(({ el }) => {
    if (el instanceof HTMLAnchorElement) el.draggable = false;
    el.querySelectorAll<HTMLElement>('a, img').forEach((a) => ((a as HTMLAnchorElement).draggable = false));
  });
  desk.addEventListener('dragstart', (e) => e.preventDefault());

  const readK = () => {
    k = parseFloat(getComputedStyle(desk).getPropertyValue('--k')) || 1;
  };

  /** Where the transform currently puts a local point (gx, gy), relative to the card's center. */
  function project(it: Item, gx: number, gy: number): [number, number] {
    const s = it.s.value * k;
    const sx = s * (1 + it.q.value);
    const sy = s * (1 - it.q.value);
    const a = (it.r.value * Math.PI) / 180;
    const c = Math.cos(a);
    const n = Math.sin(a);
    return [c * sx * gx - n * sy * gy, n * sx * gx + c * sy * gy];
  }

  /** Offset that keeps the pinned point exactly under the cursor. */
  function pinOffset(it: Item): [number, number] {
    if (!it.pin) return [0, 0];
    const [px, py] = project(it, it.pin.gx, it.pin.gy);
    return [it.pin.mx - px, it.pin.my - py];
  }

  function render(it: Item) {
    const s = it.s.value * k;
    const q = it.q.value;
    const [ox, oy] = pinOffset(it);
    const t =
      `translate3d(${(it.x.value + ox).toFixed(1)}px, ${(it.y.value + oy).toFixed(1)}px, 0) ` +
      `rotate(${it.r.value.toFixed(2)}deg) scale(${(s * (1 + q)).toFixed(4)}, ${(s * (1 - q)).toFixed(4)})`;
    if (t !== it.lastT) {
      it.el.style.transform = t;
      it.lastT = t;
    }
    const lift = clamp((it.s.value - 1) / 0.06, 0, 1);
    const l = lift.toFixed(2);
    if (l !== it.lastL && it.shadow) {
      it.lastL = l;
      it.shadow.style.opacity = l;
    }
  }

  function kick(it?: Item) {
    if (it) it.active = true;
    if (running) return;
    running = true;
    animate((dt) => {
      let moving = false;
      const now = performance.now();
      for (const it of items) {
        if (!it.active) continue;
        // Pointer resting mid-drag: the card levels out instead of staying tilted.
        if (it.dragging && drag && drag.it === it && now - drag.lastT > 70) it.r.target = it.baseR;
        if (!it.dragging) {
          it.x.step(dt);
          it.y.step(dt);
        }
        it.r.step(dt);
        it.s.step(dt);
        it.q.step(dt);
        const still = !it.dragging && it.x.settled && it.y.settled && it.r.settled && it.s.settled && it.q.settled;
        if (still) {
          [it.x, it.y, it.r, it.s, it.q].forEach((sp) => sp.set(sp.target));
          it.active = false;
        } else moving = true;
        render(it);
      }
      running = moving;
      return moving;
    });
  }

  function bounds(it: Item) {
    const dr = desk.getBoundingClientRect();
    const er = it.el.getBoundingClientRect();
    const b = {
      minX: it.x.value - (er.left - dr.left) + 12,
      maxX: it.x.value + (dr.right - er.right) - 12,
      minY: it.y.value - (er.top - dr.top) + 30,
      maxY: it.y.value + (dr.bottom - er.bottom) - 12,
    };
    if (b.minX > b.maxX) b.minX = b.maxX = it.x.value;
    if (b.minY > b.maxY) b.minY = b.maxY = it.y.value;
    return b;
  }

  const rubber = (v: number, min: number, max: number) =>
    v < min ? min + (v - min) * 0.3 : v > max ? max + (v - max) * 0.3 : v;

  /* ── Persistence ── */
  function load(): Record<string, [number, number]> {
    try {
      return JSON.parse(localStorage.getItem(STORE) || '{}');
    } catch {
      return {};
    }
  }
  function save() {
    const data: Record<string, [number, number]> = {};
    for (const it of items) {
      // A card the cat just pushed still belongs at home.
      const [tx, ty] = it.home ?? [it.x.target, it.y.target];
      const x = Math.round(tx);
      const y = Math.round(ty);
      if (x || y) data[it.id] = [x, y];
    }
    try {
      if (Object.keys(data).length) localStorage.setItem(STORE, JSON.stringify(data));
      else localStorage.removeItem(STORE);
    } catch {}
    desk.classList.toggle('is-messy', Object.keys(data).length > 0);
  }

  /* ── Pointer interaction ── */
  /* ── The cat pushes cards: they wobble away, then ease back home on their own ── */
  function settleHome(it: Item) {
    clearTimeout(it.homeTimer);
    it.home = null;
  }
  function nudge(it: Item, dx: number, dy: number, hold: number) {
    if (!enabled || it.dragging || reducedMotion()) return;
    it.home ??= [it.x.target, it.y.target];
    clearTimeout(it.homeTimer);
    const [hx, hy] = it.home;
    // Never further than 70px from home, however often he pushes.
    it.x.config(300, 17).target = clamp(it.x.target + dx, hx - 70, hx + 70);
    it.y.config(300, 17).target = clamp(it.y.target + dy, hy - 70, hy + 70);
    it.x.velocity += dx * 5;
    it.r.config(240, 9).velocity += Math.sign(dx) * Math.min(90, Math.abs(dx) * 3); // wobble
    it.q.velocity += Math.min(1.2, Math.abs(dx) / 30); // squash from the hit
    kick(it);
    it.homeTimer = window.setTimeout(() => {
      if (it.dragging || !it.home) return;
      it.x.config(42, 11).target = it.home[0]; // slow, soft slide back
      it.y.config(42, 11).target = it.home[1];
      it.home = null;
      kick(it);
    }, hold);
  }
  document.addEventListener('desk:nudge', (e) => {
    const { id, dx = 0, dy = 0, hold = 2800 } = (e as CustomEvent<{ id: string; dx?: number; dy?: number; hold?: number }>).detail || {};
    const it = items.find((i) => i.id === id);
    if (it) nudge(it, dx, dy, hold);
  });

  function onDown(e: PointerEvent, it: Item) {
    if (!enabled || e.button !== 0 || e.pointerType === 'touch' || drag) return;
    if ((e.target as HTMLElement).closest('input, textarea, select')) return;
    drag = {
      it,
      pointerId: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      ox: it.x.value,
      oy: it.y.value,
      lastX: e.clientX,
      lastY: e.clientY,
      lastT: e.timeStamp,
      vx: 0,
      vy: 0,
      started: false,
      b: { minX: 0, maxX: 0, minY: 0, maxY: 0 },
    };
    // Anticipation: a tiny press-down before anything moves.
    it.s.config(700, 32).target = 0.97;
    it.q.target = 0.02;
    kick(it);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  function onMove(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const d = drag;
    const it = d.it;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;

    if (!d.started) {
      if (Math.hypot(dx, dy) < 5) return; // tolerate tiny jitters: it's still a click (Postel's law)
      d.started = true;
      settleHome(it); // you picked it up: it's yours now, not the cat's
      it.dragging = true;
      it.el.classList.add('is-dragging');
      it.el.style.zIndex = String(++z);
      it.s.config(380, 22).target = 1.06;
      it.q.target = 0;
      it.q.velocity = -0.9; // stretch up as it lifts off
      d.b = bounds(it);
      // Pin the point you grabbed (under the original press) to the cursor.
      const r = it.el.getBoundingClientRect();
      const vx = d.sx - (r.left + r.width / 2);
      const vy = d.sy - (r.top + r.height / 2);
      const s = it.s.value * k;
      const sx = s * (1 + it.q.value) || 1;
      const sy = s * (1 - it.q.value) || 1;
      const a = (-it.r.value * Math.PI) / 180;
      it.pin = {
        gx: (Math.cos(a) * vx - Math.sin(a) * vy) / sx,
        gy: (Math.sin(a) * vx + Math.cos(a) * vy) / sy,
        mx: vx,
        my: vy,
      };
      try {
        it.el.setPointerCapture(e.pointerId);
      } catch {}
      desk.classList.add('is-messy');
    }

    const dt = Math.max(1, e.timeStamp - d.lastT) / 1000;
    const ivx = (e.clientX - d.lastX) / dt;
    const ivy = (e.clientY - d.lastY) / dt;
    d.vx = d.vx * 0.6 + ivx * 0.4;
    d.vy = d.vy * 0.6 + ivy * 0.4;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;

    // Draw where the pointer is about to be (Chrome predicts ~a frame ahead),
    // which hides most of the browser's input-to-screen delay.
    let tx = e.clientX;
    let ty = e.clientY;
    const p = e.getPredictedEvents?.()[0];
    if (p && Math.hypot(p.clientX - tx, p.clientY - ty) < 40) {
      tx = p.clientX;
      ty = p.clientY;
    }

    it.x.set(rubber(d.ox + tx - d.sx, d.b.minX, d.b.maxX));
    it.y.set(rubber(d.oy + ty - d.sy, d.b.minY, d.b.maxY));
    if (!reducedMotion()) it.r.config(320, 22).target = it.baseR + clamp(d.vx * 0.01, -12, 12);
    kick(it);
  }

  function onUp(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    const d = drag;
    const it = d.it;
    drag = null;

    if (!d.started) {
      // It was a click: release the press with a little bounce.
      it.s.config(520, 18).target = 1;
      it.q.target = 0;
      kick(it);
      return;
    }

    suppressClick = true;
    setTimeout(() => (suppressClick = false), 60);
    // Bake the pivot offset into the position, then let it spin back around its center.
    const [px, py] = pinOffset(it);
    it.pin = null;
    it.x.value += px;
    it.y.value += py;
    it.dragging = false;
    it.el.classList.remove('is-dragging');
    try {
      it.el.releasePointerCapture(e.pointerId);
    } catch {}

    if (e.timeStamp - d.lastT > 90) d.vx = d.vy = 0; // pointer had stopped: no throw
    const calm = reducedMotion();
    const vx = calm ? 0 : clamp(d.vx, -3000, 3000);
    const vy = calm ? 0 : clamp(d.vy, -3000, 3000);

    it.x.config(150, 19).target = clamp(it.x.value + vx * 0.14, d.b.minX, d.b.maxX);
    it.y.config(150, 19).target = clamp(it.y.value + vy * 0.14, d.b.minY, d.b.maxY);
    it.x.velocity = vx;
    it.y.velocity = vy;
    it.r.config(170, calm ? 30 : 8).target = it.baseR; // wobble: follow-through
    it.s.config(420, 15).target = 1; // undershoots → lands with a squash
    if (!calm) it.q.velocity = 1.4;
    kick(it);
    save();
  }

  desk.addEventListener(
    'click',
    (e) => {
      if (suppressClick) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );

  items.forEach((it) => it.el.addEventListener('pointerdown', (e) => onDown(e, it)));

  /* ── Tidy up: pose-to-pose back to the layout ── */
  function tidy() {
    if (!enabled) return;
    items.forEach(settleHome);
    const ordered = [...items].sort((a, b) => a.order - b.order);
    ordered.forEach((it, i) => {
      setTimeout(() => {
        it.x.config(170, 17).target = 0;
        it.y.config(200, 18).target = 0;
        it.r.config(160, 10).target = it.baseR;
        it.s.config(420, 14).target = 1;
        it.s.velocity = reducedMotion() ? 0 : 1.2;
        kick(it);
      }, reducedMotion() ? 0 : i * 45);
    });
    try {
      localStorage.removeItem(STORE);
    } catch {}
    desk.classList.remove('is-messy');
    toast(strings.toast.tidied);
  }
  desk.querySelector('[data-desk-tidy]')?.addEventListener('click', tidy);
  document.addEventListener('desk:tidy', tidy);

  /* ── Enable / disable with the layout ── */
  function enable(withEntrance: boolean) {
    readK();
    enabled = true;
    desk.classList.toggle('is-live', finePointer.matches);
    const saved = load();

    // Measure at the resting layout, then clamp saved positions into today's window size.
    items.forEach((it) => {
      [it.x, it.y, it.s, it.q].forEach((sp) => sp.set(sp === it.s ? 1 : 0));
      it.r.set(it.baseR);
      render(it);
    });
    items.forEach((it) => {
      const pos = saved[it.id];
      if (!pos) return;
      const b = bounds(it);
      it.x.set(clamp(pos[0], b.minX, b.maxX));
      it.y.set(clamp(pos[1], b.minY, b.maxY));
      render(it);
    });
    desk.classList.toggle('is-messy', Object.keys(saved).length > 0);

    if (!withEntrance || reducedMotion()) {
      desk.classList.add('desk-ready');
      return;
    }

    // Entrance: cards drop onto the desk one by one, profile first (staging).
    const ordered = [...items].sort((a, b) => a.order - b.order);
    ordered.forEach((it, i) => {
      const tx = it.x.value;
      const ty = it.y.value;
      it.x.set(tx + (Math.random() - 0.5) * 90);
      it.y.set(ty - 80 - Math.random() * 70);
      it.r.set(it.baseR + (Math.random() - 0.5) * 26);
      it.s.set(0.86);
      it.el.style.opacity = '0';
      render(it);
      setTimeout(() => {
        it.el.style.transition = 'opacity 280ms ease-out';
        it.el.style.opacity = '1';
        it.x.config(110, 15).target = tx; // different x/y stiffness → a curved path
        it.y.config(170, 16).target = ty;
        it.r.config(130, 9).target = it.baseR;
        it.s.config(260, 13).target = 1;
        kick(it);
      }, 120 + i * 75);
    });
    desk.classList.add('desk-ready');
  }

  function disable() {
    enabled = false;
    items.forEach(settleHome);
    desk.classList.remove('is-live', 'is-messy');
    items.forEach((it) => {
      it.active = false;
      it.dragging = false;
      it.pin = null;
      it.el.style.transform = '';
      it.el.style.opacity = '';
      it.el.style.transition = '';
      it.el.style.zIndex = '';
      it.lastT = '';
      it.lastL = '';
      if (it.shadow) {
        it.shadow.style.opacity = '';
        it.shadow.style.transform = '';
      }
      it.el.classList.remove('is-dragging');
    });
    desk.classList.add('desk-ready');
  }

  if (wide.matches) enable(true);
  else disable();

  wide.addEventListener('change', () => (wide.matches ? enable(false) : disable()));
  finePointer.addEventListener('change', () => desk.classList.toggle('is-live', enabled && finePointer.matches));
  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    if (!enabled) return;
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      const before = k;
      readK();
      if (before !== k) items.forEach(render);
    });
  });
}

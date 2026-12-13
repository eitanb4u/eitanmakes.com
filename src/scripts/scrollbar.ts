/**
 * Overlay scrollbar, macOS style: invisible at rest, it fades in while you scroll
 * or when the pointer reaches the edge, then fades away. The thumb can be dragged
 * (it widens under the pointer, Fitts's law) and clicking the track pages up/down.
 * The native bar is hidden, but wheel, touch, keyboard and screen readers keep
 * scrolling the real element exactly as before.
 */
export interface OverlayScrollbar {
  /** Re-measure (after opening, filtering, resizing). */
  refresh(): void;
  /** Show briefly, as a hint that there's more to scroll. */
  flash(ms?: number): void;
  /** Stay hidden for a moment (e.g. while a sheet animates in and resets its scroll). */
  hush(ms: number): void;
}

export function overlayScrollbar(scroller: HTMLElement, inset = 10): OverlayScrollbar {
  const host = scroller.parentElement!;
  scroller.classList.add('has-oscroll');

  const rail = document.createElement('div');
  rail.className = 'oscroll';
  rail.setAttribute('aria-hidden', 'true');
  rail.hidden = true;
  const thumb = document.createElement('div');
  thumb.className = 'oscroll-thumb';
  rail.append(thumb);
  host.append(rail);

  let maxScroll = 0;
  let maxThumb = 0;
  let hideTimer = 0;
  let raf = 0;
  let hovering = false;
  let quietUntil = 0;
  let drag: { id: number; y: number; top: number } | null = null;

  const sync = () => {
    raf = 0;
    const y = maxScroll > 0 ? (scroller.scrollTop / maxScroll) * maxThumb : 0;
    thumb.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
  };

  const refresh = () => {
    const h = scroller.clientHeight;
    maxScroll = scroller.scrollHeight - h;
    rail.hidden = !h || maxScroll < 2;
    if (rail.hidden) return;
    const railH = h - inset * 2;
    const thumbH = Math.max(40, (railH * h) / scroller.scrollHeight);
    maxThumb = railH - thumbH;
    // Sit on the scroller's inline-end edge (left in Hebrew), measured on the untransformed layout.
    const rtl = getComputedStyle(scroller).direction === 'rtl';
    const end = rtl ? scroller.offsetLeft : host.clientWidth - scroller.offsetLeft - scroller.offsetWidth;
    rail.style.top = `${scroller.offsetTop + inset}px`;
    rail.style.height = `${railH}px`;
    rail.style.setProperty('--end', `${Math.max(0, end)}px`);
    thumb.style.height = `${thumbH.toFixed(1)}px`;
    sync();
  };

  const hideSoon = (ms: number) => {
    clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => {
      if (!hovering && !drag) rail.classList.remove('is-on');
    }, ms);
  };

  const flash = (ms = 1100) => {
    refresh();
    if (rail.hidden) return;
    rail.classList.add('is-on');
    hideSoon(ms);
  };

  scroller.addEventListener(
    'scroll',
    () => {
      if (!raf) raf = requestAnimationFrame(sync);
      if (performance.now() < quietUntil) return;
      rail.classList.add('is-on');
      hideSoon(900);
    },
    { passive: true },
  );

  // Pointer near the edge reveals the bar, so mouse users can always find it.
  scroller.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || rail.hidden) return;
    const r = scroller.getBoundingClientRect();
    const rtl = getComputedStyle(scroller).direction === 'rtl';
    const fromEdge = rtl ? e.clientX - r.left : r.right - e.clientX;
    if (fromEdge < 28) {
      rail.classList.add('is-on');
      hideSoon(900);
    }
  });

  rail.addEventListener('pointerenter', () => {
    hovering = true;
    rail.classList.add('is-on', 'is-hover');
  });
  rail.addEventListener('pointerleave', () => {
    hovering = false;
    rail.classList.remove('is-hover');
    hideSoon(700);
  });

  // Drag the thumb.
  thumb.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    drag = { id: e.pointerId, y: e.clientY, top: scroller.scrollTop };
    try {
      thumb.setPointerCapture(e.pointerId);
    } catch {}
    rail.classList.add('is-drag', 'is-on');
  });
  thumb.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || maxThumb <= 0) return;
    scroller.scrollTop = drag.top + ((e.clientY - drag.y) * maxScroll) / maxThumb;
  });
  const endDrag = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    rail.classList.remove('is-drag');
    hideSoon(900);
  };
  thumb.addEventListener('pointerup', endDrag);
  thumb.addEventListener('pointercancel', endDrag);

  // Click the track: page toward the click, like a native scrollbar.
  rail.addEventListener('pointerdown', (e) => {
    if (e.target !== rail || e.button !== 0) return;
    e.preventDefault();
    const above = e.clientY < thumb.getBoundingClientRect().top;
    scroller.scrollBy({ top: (above ? -1 : 1) * scroller.clientHeight * 0.85, behavior: 'smooth' });
  });

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => refresh());
    ro.observe(scroller);
    [...scroller.children].forEach((c) => ro.observe(c));
  }
  refresh();

  const hush = (ms: number) => {
    quietUntil = performance.now() + ms;
    clearTimeout(hideTimer);
    rail.classList.remove('is-on');
  };

  return { refresh, flash, hush };
}

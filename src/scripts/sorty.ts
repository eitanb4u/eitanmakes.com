/**
 * Sorty demo: messy files fly in arcs into their folders,
 * each folder gulps (squash & stretch) as a file lands. Loops while on screen.
 */
import { reducedMotion } from './spring';
import { cssVar } from './ui';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

class SortyDemo {
  private files: HTMLElement[];
  private folders = new Map<string, { el: HTMLElement; icon: HTMLElement; count: HTMLElement; n: number }>();
  private progress: HTMLElement;
  private status: HTMLElement;
  private running = false;

  constructor(private root: HTMLElement) {
    this.files = [...root.querySelectorAll<HTMLElement>('.s-file')];
    root.querySelectorAll<HTMLElement>('[data-folder]').forEach((el) =>
      this.folders.set(el.dataset.folder!, {
        el,
        icon: el.querySelector('.s-folder-icon')!,
        count: el.querySelector('.s-count')!,
        n: 0,
      }),
    );
    this.progress = root.querySelector('.s-progress')!;
    this.status = root.querySelector('.s-status b')!;
  }

  get visible() {
    return this.root.classList.contains('is-visible') && !reducedMotion();
  }

  async start() {
    if (this.running) return;
    this.running = true;
    await wait(700); // let any opening animation finish first
    while (this.visible) {
      await this.sortAll();
      if (!this.visible) break;
      await wait(1800);
      await this.reset();
      await wait(900);
    }
    this.running = false;
  }

  private async sortAll() {
    let done = 0;
    const total = this.files.length;
    await Promise.all(
      this.files.map(async (file, i) => {
        await wait(i * 230);
        await this.fly(file);
        done++;
        this.status.textContent = String(done);
        this.progress.style.setProperty('--prog', `${(done / total) * 100}%`);
      }),
    );
    this.root.classList.add('is-done');
  }

  private fly(file: HTMLElement) {
    const folder = this.folders.get(file.dataset.to!)!;
    const fr = file.getBoundingClientRect();
    const tr = folder.icon.getBoundingClientRect();
    const em = parseFloat(getComputedStyle(this.root).fontSize) || 10;
    const dx = tr.left + tr.width / 2 - (fr.left + fr.width / 2);
    const dy = tr.top + tr.height / 2 - (fr.top + fr.height / 2);
    const rot = parseFloat(file.style.getPropertyValue('--fr')) || 0;
    // Quadratic Bézier with the control point lifted: a natural throwing arc.
    const cx = dx * 0.5;
    const cy = Math.min(0, dy) - 7 * em;
    const frames: Keyframe[] = [];
    const N = 16;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const u = 1 - t;
      const x = 2 * u * t * cx + t * t * dx;
      const y = 2 * u * t * cy + t * t * dy;
      const s = 1 - 0.65 * t * t;
      const r = rot * u + 360 * 0.08 * t;
      frames.push({
        transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${s.toFixed(3)})`,
        opacity: t > 0.86 ? (1 - t) / 0.14 : 1,
        offset: t,
      });
    }
    const anim = file.animate(frames, { duration: 780, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
    return anim.finished.then(() => {
      folder.n++;
      folder.count.textContent = String(folder.n);
      folder.el.classList.remove('is-gulp');
      void folder.el.offsetWidth;
      folder.el.classList.add('is-gulp');
    });
  }

  private async reset() {
    const easing = cssVar('--spring-bouncy') || 'ease-out';
    this.root.classList.remove('is-done');
    this.folders.forEach((f) => {
      f.n = 0;
      f.count.textContent = '0';
      f.el.classList.remove('is-gulp');
    });
    this.status.textContent = '0';
    this.progress.style.setProperty('--prog', '0%');
    await Promise.all(
      this.files.map((file, i) => {
        file.getAnimations().forEach((a) => a.cancel());
        const rot = file.style.getPropertyValue('--fr') || '0deg';
        return file.animate(
          [
            { opacity: 0, transform: `rotate(${rot}) scale(0.3)` },
            { opacity: 1, transform: `rotate(${rot}) scale(1)` },
          ],
          { duration: 560, easing, delay: i * 45, fill: 'backwards' },
        ).finished;
      }),
    );
  }
}

/** Mark mock screens visible/hidden (pauses their CSS loops off-screen) and drive Sorty. */
export function initViz() {
  const vizzes = [...document.querySelectorAll<HTMLElement>('.viz')];
  const demos = new Map<HTMLElement, SortyDemo>();
  vizzes.forEach((v) => v.hasAttribute('data-sorty') && demos.set(v, new SortyDemo(v)));
  if (!('IntersectionObserver' in window)) {
    vizzes.forEach((v) => v.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLElement;
        v.classList.toggle('is-visible', e.isIntersecting);
        if (e.isIntersecting) demos.get(v)?.start();
      }
    },
    { threshold: 0.35 },
  );
  vizzes.forEach((v) => io.observe(v));
}

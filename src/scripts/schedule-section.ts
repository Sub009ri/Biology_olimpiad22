import { eventStates, type ScheduleEvent } from '../lib/schedule';
import { rungs, strandPath } from '../lib/helix';

const list = document.querySelector<HTMLElement>('[data-schedule]');
const svg = document.querySelector<SVGSVGElement>('[data-helix]');

if (list) {
  const events = JSON.parse(list.dataset.events ?? '[]') as ScheduleEvent[];
  const states = eventStates(events, new Date());
  list.querySelectorAll<HTMLElement>('[data-event-id]').forEach((li) => {
    li.dataset.state = states[li.dataset.eventId ?? ''] ?? 'upcoming';
  });
}

if (svg) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw = () => {
    const width = svg.clientWidth;
    const height = svg.clientHeight;
    if (!width || !height) return;
    const o = { width, height, phase: reduce ? 0 : window.scrollY / 120 };
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const lines = rungs(o)
      .map((r) => `<line class="rung" x1="${r.x1.toFixed(1)}" y1="${r.y}" x2="${r.x2.toFixed(1)}" y2="${r.y}" style="opacity:${(0.25 + 0.6 * r.depth).toFixed(2)}"/>`)
      .join('');
    svg.innerHTML = `${lines}<path class="strand" d="${strandPath(o, 0)}"/><path class="strand back" d="${strandPath(o, Math.PI)}"/>`;
  };
  let raf = 0;
  const queue = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(draw);
  };
  draw();
  window.addEventListener('resize', queue);
  if (!reduce) window.addEventListener('scroll', queue, { passive: true });
}

import { nextEvent, splitDuration, type ScheduleEvent } from '../lib/schedule';

document.querySelectorAll<HTMLElement>('[data-countdown]').forEach((el) => {
  const events = JSON.parse(el.dataset.events ?? '[]') as ScheduleEvent[];
  const titles = JSON.parse(el.dataset.titles ?? '{}') as Record<string, string>;
  const titleEl = el.querySelector<HTMLElement>('[data-countdown-title]');

  const tick = (): boolean => {
    const now = new Date();
    const ev = nextEvent(events, now);
    if (!ev) {
      el.hidden = true;
      return false;
    }
    el.hidden = false;
    if (titleEl) titleEl.textContent = titles[ev.id] ?? '';
    const parts = splitDuration(Date.parse(ev.start) - now.getTime());
    for (const [unit, value] of Object.entries(parts)) {
      const u = el.querySelector(`[data-unit="${unit}"]`);
      if (u) u.textContent = String(value).padStart(2, '0');
    }
    return true;
  };

  if (tick()) setInterval(tick, 1000);
});

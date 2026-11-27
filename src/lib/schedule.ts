export interface ScheduleEvent {
  id: string;
  start: string;
  end: string;
  group?: string;
}

/** Copy of events ordered by start time (CMS edits may leave them unordered). */
export function sortEvents<T extends ScheduleEvent>(events: T[]): T[] {
  return [...events].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

export type EventState = 'past' | 'current' | 'upcoming';
export type RegistrationStatus = 'before' | 'open' | 'closed';

export function eventStates(events: ScheduleEvent[], now: Date): Record<string, EventState> {
  const out: Record<string, EventState> = {};
  const t = now.getTime();
  let currentAssigned = false;
  for (const e of sortEvents(events)) {
    if (Date.parse(e.end) < t) {
      out[e.id] = 'past';
    } else if (!currentAssigned) {
      out[e.id] = 'current';
      currentAssigned = true;
    } else {
      out[e.id] = 'upcoming';
    }
  }
  return out;
}

export function nextEvent(events: ScheduleEvent[], now: Date): ScheduleEvent | null {
  const t = now.getTime();
  return sortEvents(events).find((e) => Date.parse(e.start) > t) ?? null;
}

export function registrationWindow(events: ScheduleEvent[]): { open: string; close: string } {
  const reg = events.find((e) => e.id === 'registration');
  if (!reg) throw new Error('schedule has no "registration" event');
  return { open: reg.start, close: reg.end };
}

export function registrationStatus(window: { open: string; close: string }, now: Date): RegistrationStatus {
  const t = now.getTime();
  if (t < Date.parse(window.open)) return 'before';
  if (t > Date.parse(window.close)) return 'closed';
  return 'open';
}

export function splitDuration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(s / 86_400),
    hours: Math.floor((s % 86_400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

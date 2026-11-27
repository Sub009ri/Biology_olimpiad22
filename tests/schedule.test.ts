import { describe, expect, it } from 'vitest';
import {
  eventStates, nextEvent, registrationStatus, registrationWindow, sortEvents, splitDuration, type ScheduleEvent,
} from '../src/lib/schedule';
import schedule from '../src/data/schedule.json';

const events: ScheduleEvent[] = [
  { id: 'a', start: '2027-01-01T00:00:00+06:00', end: '2027-01-01T23:59:59+06:00' },
  { id: 'b', start: '2027-01-05T10:00:00+06:00', end: '2027-01-05T18:00:00+06:00' },
  { id: 'c', start: '2027-02-01T00:00:00+06:00', end: '2027-02-01T23:59:59+06:00' },
];
const at = (iso: string) => new Date(iso);

describe('eventStates', () => {
  it('marks the first event current before everything starts', () => {
    expect(eventStates(events, at('2026-12-01T00:00:00+06:00'))).toEqual({ a: 'current', b: 'upcoming', c: 'upcoming' });
  });
  it('marks the running event current and earlier ones past', () => {
    expect(eventStates(events, at('2027-01-05T12:00:00+06:00'))).toEqual({ a: 'past', b: 'current', c: 'upcoming' });
  });
  it('marks the next event current in the gap between events', () => {
    expect(eventStates(events, at('2027-01-10T12:00:00+06:00'))).toEqual({ a: 'past', b: 'past', c: 'current' });
  });
  it('marks all past after the last event', () => {
    expect(eventStates(events, at('2027-03-01T00:00:00+06:00'))).toEqual({ a: 'past', b: 'past', c: 'past' });
  });
});

describe('unordered input', () => {
  const shuffled = [events[2], events[0], events[1]];
  it('sortEvents orders by start', () => {
    expect(sortEvents(shuffled).map((e) => e.id)).toEqual(['a', 'b', 'c']);
  });
  it('eventStates and nextEvent do not depend on input order', () => {
    expect(eventStates(shuffled, at('2027-01-05T12:00:00+06:00'))).toEqual({ a: 'past', b: 'current', c: 'upcoming' });
    expect(nextEvent(shuffled, at('2026-12-01T00:00:00+06:00'))?.id).toBe('a');
  });
});

describe('nextEvent', () => {
  it('returns the first event that has not started', () => {
    expect(nextEvent(events, at('2026-12-01T00:00:00+06:00'))?.id).toBe('a');
    expect(nextEvent(events, at('2027-01-05T12:00:00+06:00'))?.id).toBe('c');
  });
  it('returns null when everything has started', () => {
    expect(nextEvent(events, at('2027-02-01T01:00:00+06:00'))).toBeNull();
  });
});

describe('registrationWindow', () => {
  it('takes the window from the registration event', () => {
    const evs = [{ id: 'registration', start: 's', end: 'e' }, ...events];
    expect(registrationWindow(evs)).toEqual({ open: 's', close: 'e' });
  });
  it('throws when there is no registration event', () => {
    expect(() => registrationWindow(events)).toThrow();
  });
});

describe('registrationStatus', () => {
  const w = { open: '2026-12-15T00:00:00+06:00', close: '2027-01-10T23:59:59+06:00' };
  it('is before until the open moment', () => {
    expect(registrationStatus(w, new Date(Date.parse(w.open) - 1))).toBe('before');
  });
  it('is open at the open moment and at the close moment', () => {
    expect(registrationStatus(w, at(w.open))).toBe('open');
    expect(registrationStatus(w, at(w.close))).toBe('open');
  });
  it('is closed after the close moment', () => {
    expect(registrationStatus(w, new Date(Date.parse(w.close) + 1000))).toBe('closed');
  });
});

describe('splitDuration', () => {
  it('splits milliseconds into d/h/m/s', () => {
    expect(splitDuration(90_061_000)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 1 });
  });
  it('clamps negative durations to zero', () => {
    expect(splitDuration(-5000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
});

describe('schedule.json', () => {
  it('has valid dates, each event ending after it starts', () => {
    for (const e of schedule.events) {
      expect(Number.isNaN(Date.parse(e.start))).toBe(false);
      expect(Date.parse(e.end)).toBeGreaterThanOrEqual(Date.parse(e.start));
    }
  });
  it('has a registration event with the window from the regulations', () => {
    const w = registrationWindow(schedule.events);
    expect(Date.parse(w.open)).toBe(Date.parse('2026-12-15T00:00:00+06:00'));
    expect(Date.parse(w.close)).toBe(Date.parse('2027-01-06T23:59:59+06:00'));
  });
});

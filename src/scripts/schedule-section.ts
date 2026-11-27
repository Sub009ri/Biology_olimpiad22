import { eventStates, type ScheduleEvent } from '../lib/schedule';

// Mark each timeline event as past / current / upcoming for styling.
const list = document.querySelector<HTMLElement>('[data-schedule]');

if (list) {
  const events = JSON.parse(list.dataset.events ?? '[]') as ScheduleEvent[];
  const states = eventStates(events, new Date());
  list.querySelectorAll<HTMLElement>('[data-event-id]').forEach((li) => {
    li.dataset.state = states[li.dataset.eventId ?? ''] ?? 'upcoming';
  });
}

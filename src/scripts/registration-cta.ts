import schedule from '../data/schedule.json';
import { registrationStatus, registrationWindow } from '../lib/schedule';

const force = import.meta.env.PUBLIC_REG_FORCE_OPEN === 'true';
const status = force ? 'open' : registrationStatus(registrationWindow(schedule.events), new Date());

if (status !== 'open') {
  document.querySelectorAll<HTMLAnchorElement>('[data-reg-cta]').forEach((a) => {
    const text = status === 'before' ? a.dataset.before : a.dataset.closed;
    if (text) a.textContent = text;
    a.removeAttribute('href');
    a.setAttribute('aria-disabled', 'true');
  });
}

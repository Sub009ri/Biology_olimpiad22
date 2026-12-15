import schedule from '../data/schedule.json';
import regions from '../data/regions.json';
import { registrationStatus, registrationWindow } from '../lib/schedule';
import {
  normalizeEmail, normalizePhone, validateRegistration, type RegistrationData,
} from '../lib/validate';

const root = document.querySelector<HTMLElement>('[data-register]');

if (root) {
  const form = root.querySelector<HTMLFormElement>('form')!;
  const msgs = JSON.parse(root.dataset.msgs ?? '{}') as Record<string, string>;
  const submitBtn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const formError = root.querySelector<HTMLElement>('[data-form-error]')!;

  const show = (panel: string) => {
    root.querySelectorAll<HTMLElement>('[data-panel]').forEach((p) => {
      p.hidden = p.dataset.panel !== panel;
    });
  };

  const force = import.meta.env.PUBLIC_REG_FORCE_OPEN === 'true';
  const status = force ? 'open' : registrationStatus(registrationWindow(schedule.events), new Date());
  show(status === 'open' ? 'form' : status);

  const read = (): RegistrationData => {
    const fd = new FormData(form);
    const s = (k: string) => String(fd.get(k) ?? '').trim();
    return {
      lastName: s('lastName'), firstName: s('firstName'), patronymic: s('patronymic'),
      grade: s('grade'), region: s('region'), district: s('district'), school: s('school'),
      email: s('email'), phone: s('phone'), mentor: s('mentor'),
      parentName: s('parentName'), parentPhone: s('parentPhone'),
      consent: fd.get('consent') === 'on',
      consentPublish: fd.get('consentPublish') === 'on', consentPhoto: fd.get('consentPhoto') === 'on', website: s('website'), lang: root.dataset.lang ?? 'ru',
    };
  };

  const showErrors = (errors: Record<string, string | undefined>) => {
    root.querySelectorAll<HTMLElement>('[data-error-for]').forEach((el) => {
      const field = el.dataset.errorFor!;
      const code = errors[field];
      el.hidden = !code;
      el.textContent = code ? (field === 'consent' ? msgs.consent : msgs[code]) : '';
      const input = form.elements.namedItem(field);
      if (input instanceof HTMLElement) input.setAttribute('aria-invalid', code ? 'true' : 'false');
    });
  };

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    formError.hidden = true;

    const data = read();
    const errors = validateRegistration(data, regions.map((r) => r.id));
    showErrors(errors);
    const first = Object.keys(errors)[0];
    if (first) {
      const el = form.elements.namedItem(first);
      if (el instanceof HTMLElement) el.focus();
      return;
    }

    const payload = {
      ...data,
      email: normalizeEmail(data.email),
      phone: normalizePhone(data.phone),
      parentPhone: normalizePhone(data.parentPhone),
    };
    const label = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = msgs.sending;

    try {
      const endpoint = import.meta.env.PUBLIC_FORM_ENDPOINT;
      if (!endpoint) throw new Error('PUBLIC_FORM_ENDPOINT is not set');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
      const out = (await res.json()) as { ok: boolean; error?: string };
      if (out.ok) {
        root.querySelector('[data-success-email]')!.textContent = payload.email;
        show('success');
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (out.error === 'duplicate') {
        showErrors({ email: 'duplicate' });
        (form.elements.namedItem('email') as HTMLElement).focus();
        return;
      }
      formError.textContent = msgs[out.error ?? ''] ?? msgs.network;
      formError.hidden = false;
    } catch {
      formError.textContent = msgs.network;
      formError.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = label;
    }
  });
}

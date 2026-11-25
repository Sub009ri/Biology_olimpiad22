# Сайт Всекыргызстанской онлайн-олимпиады по биологии — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Статический двуязычный (RU/KG) сайт-визитка олимпиады со стилем «лабораторный журнал + кыргызский орнамент» и формой регистрации, которая пишет заявки в Google Таблицу.

**Architecture:** Astro (static output) без UI-фреймворка. Языконезависимые данные — в `src/data/*.json`, все тексты — в `src/i18n/{ru,kg}.json`. Логика (график, валидация, геометрия спирали ДНК) — чистые TS-функции в `src/lib/` с юнит-тестами Vitest; браузерные скрипты в `src/scripts/` только связывают эти функции с DOM. Форма шлёт JSON на веб-приложение Google Apps Script (`apps-script/Code.gs`).

**Tech Stack:** Node 22, Astro 6, TypeScript (strict), Vitest 5, Google Fonts (Exo 2, Inter), Google Apps Script.

**Spec:** `docs/superpowers/specs/2026-11-26-bio-olympiad-site-design.md`

## Global Constraints

- Языки: `ru` и `kg`; URL `/ru/...`, `/kg/...`; `/` → `/ru/`. Атрибут `<html lang>`: `ru` / `ky`.
- Классы участников: только `7, 8, 9, 10, 11`.
- Окно регистрации: `2026-12-15T00:00:00+06:00` — `2027-01-10T23:59:59+06:00`. Все даты — в UTC+6 (Бишкек).
- Один e-mail — один участник (проверка дубликата в Apps Script, без учёта регистра и пробелов).
- Телефон хранится как `+996` + 9 цифр.
- Палитра: фон `#F6F3EA`, основной `#2F4A12`, вторичный `#5B7F2A`, акцент золотой `#C9971C` (только кнопки регистрации, текущее событие, мелкие детали орнамента), текст `#1E2A12`.
- Шрифты: заголовки Exo 2 (700/800), текст Inter (400–700). Оба содержат ң, ө, ү.
- Никаких фейковых контактов: если контакт `null`, он не показывается.
- Орнамент и иллюстрации — только собственные SVG из этого плана.
- `prefers-reduced-motion: reduce` и устройства без точного указателя: линза отключена, спираль не вращается, анимации — простое появление или отсутствуют.
- Переопределения для тестов: `PUBLIC_REG_FORCE_OPEN=true` (сайт), свойство скрипта `IGNORE_WINDOW=true` (Apps Script). В продакшене не задаются.
- Коммиты заканчиваются строкой `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## File Structure

```
astro.config.mjs            — static, redirect / → /ru/
package.json, tsconfig.json, vitest.config.ts, .gitignore, .env.example
.claude/launch.json         — dev server для превью
public/
  logo.png, favicon.svg
  ornament/hex.svg, shyrdak.svg, kochkor.svg, curl.svg
src/
  env.d.ts
  styles/global.css         — токены, база, кнопки, reveal/draw
  data/schedule.json, team.json, contacts.json, regions.json
  i18n/ru.json, kg.json, index.ts
  lib/schedule.ts           — состояния событий, ближайшее событие, окно регистрации, разбиение длительности
  lib/validate.ts           — нормализация и валидация анкеты
  lib/helix.ts              — геометрия спирали ДНК
  lib/text.ts               — инициалы
  scripts/reveal.ts, menu.ts, countdown.ts, registration-cta.ts, lens.ts, schedule-section.ts, register-form.ts
  layouts/Layout.astro
  components/Header, Footer, Tunduk, Ornament, SectionTitle, Hero, Schedule, Rules, Faq, Team, Contacts, RegisterForm (.astro)
  pages/[lang]/index.astro, pages/[lang]/register.astro
tests/schedule.test.ts, validate.test.ts, helix.test.ts, text.test.ts, content.test.ts
apps-script/Code.gs, apps-script/README.md
README.md
```

---

### Task 1: Каркас проекта, токены стиля, статические ассеты

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, `.env.example`, `src/env.d.ts`, `src/styles/global.css`, `public/favicon.svg`, `public/ornament/hex.svg`, `public/ornament/shyrdak.svg`, `public/ornament/kochkor.svg`, `public/ornament/curl.svg`, `.claude/launch.json`
- Copy: `assets/logo.png` → `public/logo.png`

**Interfaces:**
- Produces: CSS-классы `.container`, `.section`, `.btn`, `.btn-gold`, `.btn-sm`, `.card`, `.reveal`, `.draw`, `.visually-hidden`; CSS-переменные `--paper --paper-2 --green --green-2 --gold --gold-2 --ink --muted --line --font-head --font-body --radius`; ассеты `/logo.png`, `/favicon.svg`, `/ornament/*.svg`; npm-скрипты `dev`, `build`, `preview`, `test`.

- [ ] **Step 1: package.json**

```json
{
  "name": "bio-olympiad-kg",
  "type": "module",
  "private": true,
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "test": "vitest run"
  }
}
```

- [ ] **Step 2: Установить зависимости**

Run: `npm install astro@6 && npm install -D vitest@5 typescript`
Expected: устанавливается без ошибок, в `package.json` появляются `dependencies.astro` и `devDependencies.vitest`, `typescript`.

- [ ] **Step 3: Конфиги**

`astro.config.mjs`:
```js
import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  redirects: { '/': '/ru/' },
});
```

`tsconfig.json`:
```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
```

`vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['tests/**/*.test.ts'] },
});
```

`.gitignore`:
```
node_modules/
dist/
.astro/
.env
```

`.env.example`:
```
# URL веб-приложения Google Apps Script (см. apps-script/README.md)
PUBLIC_FORM_ENDPOINT=
# Только для локального теста формы до 15 декабря. В продакшене не задавать.
PUBLIC_REG_FORCE_OPEN=
```

`src/env.d.ts`:
```ts
/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_FORM_ENDPOINT?: string;
  readonly PUBLIC_REG_FORCE_OPEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

`.claude/launch.json`:
```json
{
  "version": "0.0.1",
  "configurations": [
    { "name": "astro-dev", "runtimeExecutable": "npm", "runtimeArgs": ["run", "dev"], "port": 4321 }
  ]
}
```

- [ ] **Step 4: Логотип и SVG-ассеты**

Run: `mkdir -p public/ornament && cp assets/logo.png public/logo.png`

`public/favicon.svg` (шестиугольник логотипа + тундук):
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="#2F4A12" stroke-width="5">
  <path d="M32 4 56 18v28L32 60 8 46V18Z" fill="#F6F3EA"/>
  <circle cx="32" cy="32" r="12" stroke="#C9971C" stroke-width="3"/>
  <path d="M20 28h24M20 36h24M28 20v24M36 20v24" stroke="#C9971C" stroke-width="2"/>
</svg>
```

`public/ornament/hex.svg` (сетка-соты):
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="56" height="100" viewBox="0 0 56 100">
  <path d="M28 66 0 50V16L28 0l28 16v34L28 66v34" fill="none" stroke="#2F4A12" stroke-opacity=".07" stroke-width="1"/>
</svg>
```

`public/ornament/shyrdak.svg` (ромб с рогами, ~5% прозрачности):
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120" fill="none" stroke="#2F4A12" stroke-opacity=".05" stroke-width="2" stroke-linecap="round">
  <path d="M60 20 100 60 60 100 20 60Z"/>
  <path d="M60 40c0-10-10-14-15-8-4 5 2 10 6 6M60 40c0-10 10-14 15-8 4 5-2 10-6 6"/>
  <path d="M60 80c0 10-10 14-15 8-4-5 2-10 6-6M60 80c0 10 10 14 15 8 4-5-2-10-6-6"/>
</svg>
```

`public/ornament/kochkor.svg` (повторяемая плитка «кочкор мүйүз»):
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="28" viewBox="0 0 48 28" fill="none" stroke="#2F4A12" stroke-width="1.6" stroke-linecap="round">
  <path d="M0 26h48"/>
  <path d="M24 26v-9c0-8-7-13-13-11-5 2-4 9 1 8 3-.5 3-4 .5-4.5"/>
  <path d="M24 17c0-8 7-13 13-11 5 2 4 9-1 8-3-.5-3-4-.5-4.5"/>
  <path d="M0 17c4 0 6 3 6 9M48 17c-4 0-6 3-6 9" stroke="#C9971C"/>
</svg>
```

`public/ornament/curl.svg` (завиток для углов карточек):
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#C9971C" stroke-width="1.6" stroke-linecap="round">
  <path d="M2 20V10c0-5 3-8 8-8s7 4 4 7c-2 2-5 0-4-2"/>
</svg>
```

- [ ] **Step 5: `src/styles/global.css`**

```css
:root {
  --paper: #F6F3EA;
  --paper-2: #EFEADC;
  --green: #2F4A12;
  --green-2: #5B7F2A;
  --gold: #C9971C;
  --gold-2: #E2B748;
  --ink: #1E2A12;
  --muted: #5D6650;
  --line: rgba(47, 74, 18, 0.18);
  --font-head: 'Exo 2', system-ui, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --radius: 14px;
  --container: 1120px;
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 88px; }
body {
  margin: 0;
  color: var(--ink);
  font: 16px/1.6 var(--font-body);
  background: url(/ornament/shyrdak.svg), url(/ornament/hex.svg), var(--paper);
}
h1, h2, h3 { font-family: var(--font-head); font-weight: 800; line-height: 1.15; color: var(--green); margin: 0 0 0.5em; }
h1 { font-size: clamp(2rem, 4.6vw, 3.4rem); }
h2 { font-size: clamp(1.6rem, 3.2vw, 2.4rem); }
h3 { font-size: 1.15rem; font-weight: 700; }
p { margin: 0 0 1em; }
a { color: var(--green); }
img { max-width: 100%; height: auto; }

.container { width: min(var(--container), 100% - 32px); margin-inline: auto; }
.section { padding: 72px 0; }

.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 14px 26px; border-radius: 999px; border: 2px solid var(--green);
  font: 600 16px/1.1 var(--font-body); color: var(--green); background: transparent;
  text-decoration: none; cursor: pointer; transition: transform 0.15s, background 0.15s;
}
.btn:hover { transform: translateY(-1px); }
.btn-gold { background: var(--gold); border-color: var(--gold); color: var(--ink); }
.btn-gold:hover { background: var(--gold-2); border-color: var(--gold-2); }
.btn-sm { padding: 10px 18px; font-size: 14px; }
.btn[aria-disabled='true'], .btn:disabled {
  background: var(--paper-2); border-color: var(--line); color: var(--muted); pointer-events: none;
}

.card { background: rgba(255, 255, 255, 0.6); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; }

.js .reveal { opacity: 0; transform: translateY(18px); transition: opacity 0.7s ease, transform 0.7s ease; }
.js .reveal.is-visible { opacity: 1; transform: none; }
.draw [pathLength] { stroke-dasharray: 1; stroke-dashoffset: 0; }
.js .draw [pathLength] { transition: stroke-dashoffset 1.8s ease; }
.js .draw:not(.is-visible) [pathLength] { stroke-dashoffset: 1; }

.visually-hidden { position: absolute !important; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { transition: none !important; animation: none !important; }
}
```

- [ ] **Step 6: Временная страница для проверки сборки**

`src/pages/[lang]/index.astro`:
```astro
---
export function getStaticPaths() {
  return [{ params: { lang: 'ru' } }, { params: { lang: 'kg' } }];
}
---
<p>ok</p>
```

Run: `npm run build`
Expected: `Complete!`, в `dist/` есть `ru/index.html`, `kg/index.html`, `index.html` (редирект с meta refresh на `/ru/`).

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: scaffold Astro project with design tokens and ornament assets

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Логика графика (`schedule.ts`) и данные графика

**Files:**
- Create: `src/data/schedule.json`, `src/lib/schedule.ts`
- Test: `tests/schedule.test.ts`

**Interfaces:**
- Produces:
  - `interface ScheduleEvent { id: string; start: string; end: string }`
  - `type EventState = 'past' | 'current' | 'upcoming'`
  - `eventStates(events: ScheduleEvent[], now: Date): Record<string, EventState>` — прошедшие (`end < now`) → `past`; первое не прошедшее → `current`; остальные → `upcoming`.
  - `nextEvent(events: ScheduleEvent[], now: Date): ScheduleEvent | null` — первое событие с `start > now`.
  - `type RegistrationStatus = 'before' | 'open' | 'closed'`
  - `registrationStatus(window: { open: string; close: string }, now: Date): RegistrationStatus`
  - `splitDuration(ms: number): { days: number; hours: number; minutes: number; seconds: number }`
  - `src/data/schedule.json`: `{ registration: { open, close }, events: ScheduleEvent[] }` с id `registration, instructions, stage1, stage1Results, stage1Summary, stage2`.

- [ ] **Step 1: Данные графика `src/data/schedule.json`**

```json
{
  "registration": { "open": "2026-12-15T00:00:00+06:00", "close": "2027-01-10T23:59:59+06:00" },
  "events": [
    { "id": "registration", "start": "2026-12-15T00:00:00+06:00", "end": "2027-01-10T23:59:59+06:00" },
    { "id": "instructions", "start": "2027-01-12T00:00:00+06:00", "end": "2027-01-12T23:59:59+06:00" },
    { "id": "stage1", "start": "2027-01-15T10:00:00+06:00", "end": "2027-01-15T18:00:00+06:00" },
    { "id": "stage1Results", "start": "2027-01-18T00:00:00+06:00", "end": "2027-01-18T23:59:59+06:00" },
    { "id": "stage1Summary", "start": "2027-01-19T00:00:00+06:00", "end": "2027-01-19T23:59:59+06:00" },
    { "id": "stage2", "start": "2027-02-13T12:00:00+06:00", "end": "2027-02-13T15:00:00+06:00" }
  ]
}
```

- [ ] **Step 2: Написать падающий тест `tests/schedule.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import {
  eventStates, nextEvent, registrationStatus, splitDuration, type ScheduleEvent,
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

describe('nextEvent', () => {
  it('returns the first event that has not started', () => {
    expect(nextEvent(events, at('2026-12-01T00:00:00+06:00'))?.id).toBe('a');
    expect(nextEvent(events, at('2027-01-05T12:00:00+06:00'))?.id).toBe('c');
  });
  it('returns null when everything has started', () => {
    expect(nextEvent(events, at('2027-02-01T01:00:00+06:00'))).toBeNull();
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
  it('has events sorted by start, each ending after it starts', () => {
    const ev = schedule.events;
    for (let i = 0; i < ev.length; i++) {
      expect(Date.parse(ev[i].end)).toBeGreaterThanOrEqual(Date.parse(ev[i].start));
      if (i > 0) expect(Date.parse(ev[i].start)).toBeGreaterThan(Date.parse(ev[i - 1].start));
    }
  });
  it('registration window matches the registration event', () => {
    const reg = schedule.events.find((e) => e.id === 'registration')!;
    expect(reg.start).toBe(schedule.registration.open);
    expect(reg.end).toBe(schedule.registration.close);
  });
});
```

- [ ] **Step 3: Запустить — должен упасть**

Run: `npx vitest run tests/schedule.test.ts`
Expected: FAIL — `Failed to resolve import "../src/lib/schedule"`.

- [ ] **Step 4: Реализация `src/lib/schedule.ts`**

```ts
export interface ScheduleEvent {
  id: string;
  start: string;
  end: string;
}

export type EventState = 'past' | 'current' | 'upcoming';
export type RegistrationStatus = 'before' | 'open' | 'closed';

export function eventStates(events: ScheduleEvent[], now: Date): Record<string, EventState> {
  const out: Record<string, EventState> = {};
  const t = now.getTime();
  let currentAssigned = false;
  for (const e of events) {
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
  return events.find((e) => Date.parse(e.start) > t) ?? null;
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
```

- [ ] **Step 5: Запустить — должен пройти**

Run: `npx vitest run tests/schedule.test.ts`
Expected: PASS (13 tests).

- [ ] **Step 6: Commit**

```bash
git add src/data/schedule.json src/lib/schedule.ts tests/schedule.test.ts
git commit -m "feat: schedule data and event/registration-window logic

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Валидация анкеты (`validate.ts`) и список регионов

**Files:**
- Create: `src/data/regions.json`, `src/lib/validate.ts`
- Test: `tests/validate.test.ts`

**Interfaces:**
- Produces:
  - `interface RegistrationData { lastName; firstName; patronymic; grade; region; district; school; email; phone; mentor: string; consent: boolean; website: string; lang: string }` (`website` — honeypot)
  - `type ErrorCode = 'required' | 'email' | 'phone' | 'choice'`
  - `type FieldErrors = Partial<Record<keyof RegistrationData, ErrorCode>>` — ключи в порядке полей формы
  - `GRADES: readonly string[]` = `['7','8','9','10','11']`
  - `normalizeEmail(v: string): string`
  - `normalizePhone(v: string): string | null` → `'+996XXXXXXXXX'`
  - `validateRegistration(d: RegistrationData, regionIds: string[]): FieldErrors`
  - `src/data/regions.json`: `{ id: string; ru: string; kg: string }[]`

- [ ] **Step 1: `src/data/regions.json`**

```json
[
  { "id": "bishkek", "ru": "г. Бишкек", "kg": "Бишкек шаары" },
  { "id": "osh-city", "ru": "г. Ош", "kg": "Ош шаары" },
  { "id": "batken", "ru": "Баткенская область", "kg": "Баткен облусу" },
  { "id": "jalal-abad", "ru": "Джалал-Абадская область", "kg": "Жалал-Абад облусу" },
  { "id": "issyk-kul", "ru": "Иссык-Кульская область", "kg": "Ысык-Көл облусу" },
  { "id": "naryn", "ru": "Нарынская область", "kg": "Нарын облусу" },
  { "id": "osh", "ru": "Ошская область", "kg": "Ош облусу" },
  { "id": "talas", "ru": "Таласская область", "kg": "Талас облусу" },
  { "id": "chui", "ru": "Чуйская область", "kg": "Чүй облусу" }
]
```

- [ ] **Step 2: Написать падающий тест `tests/validate.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import {
  normalizeEmail, normalizePhone, validateRegistration, type RegistrationData,
} from '../src/lib/validate';

const regions = ['chui', 'bishkek'];
const valid: RegistrationData = {
  lastName: 'Асанов', firstName: 'Бакыт', patronymic: '', grade: '9', region: 'chui',
  district: 'Сокулукский район', school: 'Школа №1', email: ' Bakyt@Mail.kg ', phone: '+996 555 123 456',
  mentor: '', consent: true, website: '', lang: 'ru',
};

describe('normalizePhone', () => {
  it.each([
    ['+996 555 123 456', '+996555123456'],
    ['996555123456', '+996555123456'],
    ['0555 12-34-56', '+996555123456'],
    ['555123456', '+996555123456'],
    ['(0555) 123 456', '+996555123456'],
  ])('%s → %s', (input, out) => {
    expect(normalizePhone(input)).toBe(out);
  });
  it.each(['+99655512345', '+7 999 123 45 67', 'abc', ''])('rejects %s', (input) => {
    expect(normalizePhone(input)).toBeNull();
  });
});

describe('normalizeEmail', () => {
  it('trims and lowercases', () => {
    expect(normalizeEmail('  Bakyt@Mail.KG ')).toBe('bakyt@mail.kg');
  });
});

describe('validateRegistration', () => {
  it('accepts a valid form (patronymic and mentor optional)', () => {
    expect(validateRegistration(valid, regions)).toEqual({});
  });
  it('requires names, district and school', () => {
    const e = validateRegistration({ ...valid, lastName: ' ', firstName: '', district: '', school: '' }, regions);
    expect(e).toEqual({ lastName: 'required', firstName: 'required', district: 'required', school: 'required' });
  });
  it('requires grade and rejects grades outside 7–11', () => {
    expect(validateRegistration({ ...valid, grade: '' }, regions).grade).toBe('required');
    expect(validateRegistration({ ...valid, grade: '6' }, regions).grade).toBe('choice');
    expect(validateRegistration({ ...valid, grade: '11' }, regions).grade).toBeUndefined();
  });
  it('requires a known region', () => {
    expect(validateRegistration({ ...valid, region: '' }, regions).region).toBe('required');
    expect(validateRegistration({ ...valid, region: 'moscow' }, regions).region).toBe('choice');
  });
  it('checks email format', () => {
    expect(validateRegistration({ ...valid, email: '' }, regions).email).toBe('required');
    expect(validateRegistration({ ...valid, email: 'bakyt@mail' }, regions).email).toBe('email');
  });
  it('checks phone format', () => {
    expect(validateRegistration({ ...valid, phone: '' }, regions).phone).toBe('required');
    expect(validateRegistration({ ...valid, phone: '12345' }, regions).phone).toBe('phone');
  });
  it('requires consent', () => {
    expect(validateRegistration({ ...valid, consent: false }, regions).consent).toBe('required');
  });
  it('lists errors in form field order', () => {
    const e = validateRegistration({ ...valid, consent: false, lastName: '', email: 'x' }, regions);
    expect(Object.keys(e)).toEqual(['lastName', 'email', 'consent']);
  });
});
```

- [ ] **Step 3: Запустить — должен упасть**

Run: `npx vitest run tests/validate.test.ts`
Expected: FAIL — `Failed to resolve import "../src/lib/validate"`.

- [ ] **Step 4: Реализация `src/lib/validate.ts`**

```ts
export interface RegistrationData {
  lastName: string;
  firstName: string;
  patronymic: string;
  grade: string;
  region: string;
  district: string;
  school: string;
  email: string;
  phone: string;
  mentor: string;
  consent: boolean;
  website: string;
  lang: string;
}

export type ErrorCode = 'required' | 'email' | 'phone' | 'choice';
export type FieldErrors = Partial<Record<keyof RegistrationData, ErrorCode>>;

export const GRADES: readonly string[] = ['7', '8', '9', '10', '11'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(v: string): string {
  return v.trim().toLowerCase();
}

export function normalizePhone(v: string): string | null {
  const compact = v.replace(/[\s()-]/g, '');
  const m = /^(?:\+?996|0)?(\d{9})$/.exec(compact);
  return m ? `+996${m[1]}` : null;
}

export function validateRegistration(d: RegistrationData, regionIds: string[]): FieldErrors {
  const e: FieldErrors = {};
  const blank = (v: string) => v.trim() === '';

  if (blank(d.lastName)) e.lastName = 'required';
  if (blank(d.firstName)) e.firstName = 'required';
  if (blank(d.grade)) e.grade = 'required';
  else if (!GRADES.includes(d.grade)) e.grade = 'choice';
  if (blank(d.region)) e.region = 'required';
  else if (!regionIds.includes(d.region)) e.region = 'choice';
  if (blank(d.district)) e.district = 'required';
  if (blank(d.school)) e.school = 'required';
  if (blank(d.email)) e.email = 'required';
  else if (!EMAIL_RE.test(normalizeEmail(d.email))) e.email = 'email';
  if (blank(d.phone)) e.phone = 'required';
  else if (normalizePhone(d.phone) === null) e.phone = 'phone';
  if (!d.consent) e.consent = 'required';

  return e;
}
```

- [ ] **Step 5: Запустить — должен пройти**

Run: `npx vitest run tests/validate.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/data/regions.json src/lib/validate.ts tests/validate.test.ts
git commit -m "feat: registration form normalization and validation

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Геометрия спирали ДНК и инициалы

**Files:**
- Create: `src/lib/helix.ts`, `src/lib/text.ts`
- Test: `tests/helix.test.ts`, `tests/text.test.ts`

**Interfaces:**
- Produces:
  - `interface HelixOptions { width: number; height: number; phase: number; period?: number; pad?: number }` (по умолчанию `period = 140`, `pad = 6`)
  - `strandX(y: number, o: HelixOptions, offset: number): number`
  - `strandPath(o: HelixOptions, offset: number, step?: number): string` — SVG path `M x y L ...` от `y=0` до `y=height` включительно (по умолчанию `step = 8`)
  - `rungs(o: HelixOptions, spacing?: number): { y: number; x1: number; x2: number; depth: number }[]` — перекладины между нитями `offset 0` и `offset π`, `depth ∈ [0,1]` (по умолчанию `spacing = 28`)
  - `initials(name: string): string` — первые буквы двух первых слов, в верхнем регистре

- [ ] **Step 1: Написать падающие тесты**

`tests/helix.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { rungs, strandPath, strandX } from '../src/lib/helix';

const o = { width: 80, height: 400, phase: 0 };

describe('strandX', () => {
  it('stays inside the padded width', () => {
    for (let y = 0; y <= 400; y += 5) {
      const x = strandX(y, o, 0);
      expect(x).toBeGreaterThanOrEqual(6 - 1e-9);
      expect(x).toBeLessThanOrEqual(74 + 1e-9);
    }
  });
  it('mirrors the second strand around the center', () => {
    for (const y of [0, 33, 120, 399]) {
      expect(strandX(y, o, 0) + strandX(y, o, Math.PI)).toBeCloseTo(80, 6);
    }
  });
  it('shifts with phase', () => {
    expect(strandX(10, { ...o, phase: 1 }, 0)).not.toBeCloseTo(strandX(10, o, 0), 3);
  });
});

describe('strandPath', () => {
  it('starts with M at y=0 and ends at y=height', () => {
    const d = strandPath(o, 0);
    expect(d.startsWith('M40.0 0.0')).toBe(true);
    expect(d.trim().endsWith(' 400.0')).toBe(true);
  });
});

describe('rungs', () => {
  it('places rungs every spacing px between the strands', () => {
    const r = rungs(o);
    expect(r[0].y).toBe(14);
    expect(r[1].y - r[0].y).toBe(28);
    expect(r.every((x) => x.depth >= 0 && x.depth <= 1)).toBe(true);
    expect(r[0].x1).toBeCloseTo(strandX(14, o, 0), 6);
    expect(r[0].x2).toBeCloseTo(strandX(14, o, Math.PI), 6);
  });
});
```

`tests/text.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { initials } from '../src/lib/text';

describe('initials', () => {
  it('takes the first letters of the first two words', () => {
    expect(initials('Абдирашитов Адилет Омурбекович')).toBe('АА');
    expect(initials('  жолдошева   гульнур ')).toBe('ЖГ');
  });
  it('handles a single word', () => {
    expect(initials('Барсбек')).toBe('Б');
  });
});
```

- [ ] **Step 2: Запустить — должны упасть**

Run: `npx vitest run tests/helix.test.ts tests/text.test.ts`
Expected: FAIL — модули не найдены.

- [ ] **Step 3: Реализация**

`src/lib/helix.ts`:
```ts
export interface HelixOptions {
  width: number;
  height: number;
  phase: number;
  period?: number;
  pad?: number;
}

export function strandX(y: number, o: HelixOptions, offset: number): number {
  const period = o.period ?? 140;
  const amp = o.width / 2 - (o.pad ?? 6);
  return o.width / 2 + amp * Math.sin((y / period) * 2 * Math.PI + o.phase + offset);
}

export function strandPath(o: HelixOptions, offset: number, step = 8): string {
  const parts: string[] = [];
  for (let y = 0; y < o.height; y += step) {
    parts.push(`${parts.length ? 'L' : 'M'}${strandX(y, o, offset).toFixed(1)} ${y.toFixed(1)}`);
  }
  parts.push(`L${strandX(o.height, o, offset).toFixed(1)} ${o.height.toFixed(1)}`);
  return parts.join(' ');
}

export function rungs(o: HelixOptions, spacing = 28) {
  const period = o.period ?? 140;
  const out: { y: number; x1: number; x2: number; depth: number }[] = [];
  for (let y = spacing / 2; y < o.height; y += spacing) {
    out.push({
      y,
      x1: strandX(y, o, 0),
      x2: strandX(y, o, Math.PI),
      depth: Math.abs(Math.cos((y / period) * 2 * Math.PI + o.phase)),
    });
  }
  return out;
}
```

`src/lib/text.ts`:
```ts
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');
}
```

- [ ] **Step 4: Запустить — должны пройти**

Run: `npx vitest run tests/helix.test.ts tests/text.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/helix.ts src/lib/text.ts tests/helix.test.ts tests/text.test.ts
git commit -m "feat: DNA helix geometry and initials helper

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Тексты RU/KG, данные команды и контактов

**Files:**
- Create: `src/i18n/ru.json`, `src/i18n/kg.json`, `src/i18n/index.ts`, `src/data/team.json`, `src/data/contacts.json`
- Test: `tests/content.test.ts`

**Interfaces:**
- Consumes: `src/data/schedule.json` (ids событий), `src/data/regions.json`.
- Produces:
  - `langs: readonly ['ru','kg']`, `type Lang`, `type Dict = typeof ru`, `t(lang: Lang): Dict`, `otherLang(lang: Lang): Lang`, `htmlLang(lang: Lang): 'ru' | 'ky'`
  - Структура словаря (одинакова в ru и kg): `meta{siteName,description}`, `nav{schedule,rules,team,contacts,register,menu}`, `hero{kicker,title,tags[4],countdownTo,days,hours,minutes,seconds,cta,ctaBefore,ctaClosed,more}`, `sections{specimen,schedule,rules,faq,team,contacts}`, `schedule{<eventId>{title,date,desc}}`, `rules{cards[{title,text}],awardsTitle,awards[],fullToggle,pdf,full[{title,items[]}]}`, `faq[{q,a}]`, `team{orgTitle,orgDesc,juryTitle,juryDesc,roles{<roleKey>{title,detail}}}`, `contacts{email,phone,telegram,instagram,journal,soon}`, `footer{organizer,rights}`, `form{...,errors{required,email,phone,choice,consent,duplicate,closed,invalid,network}}`
  - `team.json`: `{ org: Member[]; jury: Member[] }`, `Member = { name: string; role: string; photo: string | null }`
  - `contacts.json`: `{ email; phone; telegram; instagram; journal: string | null }`

- [ ] **Step 1: `src/i18n/ru.json`**

```json
{
  "meta": {
    "siteName": "Всекыргызстанская олимпиада по биологии",
    "description": "Всекыргызстанская онлайн-олимпиада по биологии для учащихся 7–11 классов. Участие бесплатное. Регистрация, график, положение и команда."
  },
  "nav": { "schedule": "График", "rules": "Положение", "team": "Команда", "contacts": "Контакты", "register": "Регистрация", "menu": "Меню" },
  "hero": {
    "kicker": "Young Medical Journal · 2026–2027",
    "title": "Всекыргызстанская онлайн-олимпиада по биологии",
    "tags": ["Онлайн", "7–11 классы", "Бесплатно", "Январь–февраль 2027"],
    "countdownTo": "До события",
    "days": "дн",
    "hours": "ч",
    "minutes": "мин",
    "seconds": "сек",
    "cta": "Зарегистрироваться",
    "ctaBefore": "Регистрация откроется 15 декабря",
    "ctaClosed": "Регистрация закрыта",
    "more": "Смотреть график"
  },
  "sections": { "specimen": "Препарат №", "schedule": "График олимпиады", "rules": "Положение и правила", "faq": "Частые вопросы", "team": "Наша команда", "contacts": "Контакты" },
  "schedule": {
    "registration": { "title": "Старт регистрации", "date": "15 декабря 2026 – 10 января 2027", "desc": "Заполнение онлайн-анкеты на сайте." },
    "instructions": { "title": "Публикация инструкций", "date": "12 января 2027", "desc": "Рассылка доступов к тестовой системе и проверка связи." },
    "stage1": { "title": "I этап (отборочный)", "date": "15 января 2027, 10:00–18:00", "desc": "Онлайн-тест на 45 минут. Можно пройти в любое удобное время в указанном окне." },
    "stage1Results": { "title": "Итоги I этапа", "date": "18 января 2027", "desc": "Публикация списков прошедших во II этап." },
    "stage1Summary": { "title": "Подведение итогов I этапа", "date": "19 января 2027", "desc": "Объявление победителей, рассылка дипломов и сертификатов." },
    "stage2": { "title": "II этап (финал)", "date": "13 февраля 2027, 12:00–15:00", "desc": "Синхронное решение исследовательских задач и аналитических кейсов. Дата объявления итогов финала уточняется." }
  },
  "rules": {
    "cards": [
      { "title": "Кто участвует", "text": "Учащиеся 7, 8, 9, 10 и 11 классов школ Кыргызской Республики." },
      { "title": "Бесплатно", "text": "Участие добровольное, открытое и абсолютно бесплатное." },
      { "title": "Один e-mail — один участник", "text": "На один адрес электронной почты можно зарегистрировать только одного участника." },
      { "title": "Что нужно", "text": "Устройство с доступом в интернет: компьютер, ноутбук, планшет или смартфон." },
      { "title": "Честная игра", "text": "Запрещены сторонние подсказки, средства связи и помощь третьих лиц. Система фиксирует переключение вкладок браузера." }
    ],
    "awardsTitle": "Награждение",
    "awards": [
      "Победители и призёры определяются по итоговому рейтингу баллов отдельно в каждой параллели (7–11 классы).",
      "Занявшие I, II и III места награждаются электронными дипломами I, II и III степени.",
      "Все участники, успешно прошедшие отборочный этап, получают сертификаты участника."
    ],
    "fullToggle": "Положение полностью",
    "pdf": "Скачать PDF",
    "full": [
      { "title": "1. Общие положения", "items": [
        "1.1. Настоящее Положение определяет порядок организации, проведения, организационно-методического обеспечения и подведения итогов Всекыргызстанской онлайн-олимпиады по биологии (далее — Олимпиада).",
        "1.2. Организатором Олимпиады выступает оргкомитет академической инициативы и редакция научного журнала Young Medical Journal (YMJ) под руководством Главного редактора Абдирашитова Адилета Омурбековича.",
        "1.3. Олимпиада проводится среди учащихся 7, 8, 9, 10 и 11 классов общеобразовательных организаций Кыргызской Республики.",
        "1.4. Участие в Олимпиаде является добровольным, открытым и полностью бесплатным."
      ] },
      { "title": "2. Цели и задачи Олимпиады", "items": [
        "2.1. Выявление и развитие у учащихся творческих способностей и интереса к научно-исследовательской деятельности в области биологии и медико-биологических дисциплин.",
        "2.2. Создание условий для поддержки одарённых детей из всех регионов Кыргызской Республики.",
        "2.3. Содействие профессиональной ориентации учащихся в направлении естественных наук, биотехнологий и медицины."
      ] },
      { "title": "3. Порядок и сроки проведения", "items": [
        "3.1. Олимпиада проводится в дистанционном (онлайн) формате в два этапа.",
        "I этап (отборочный тур): онлайн-тестирование на знание базовых и углублённых разделов школьной программы по биологии.",
        "II этап (заключительный тур): решение аналитических и научно-практических кейсов повышенной сложности.",
        "3.2. Сроки проведения Олимпиады: январь–февраль 2027 года.",
        "3.3. Точный график и технический регламент прохождения туров публикуются на официальных ресурсах Олимпиады не позднее чем за 14 календарных дней до начала первого этапа."
      ] },
      { "title": "4. Оргкомитет и научно-методический совет", "items": [
        "4.1. Для руководства подготовкой и проведением Олимпиады формируется Организационный комитет (Оргкомитет).",
        "4.2. Руководство Оргкомитетом осуществляет Председатель — Абдирашитов Адилет Омурбекович.",
        "4.3. Составление и экспертная оценка олимпиадных заданий, а также рассмотрение апелляций участников возлагаются на Научно-методический совет (Жюри Олимпиады)."
      ] },
      { "title": "5. Подведение итогов и награждение", "items": [
        "5.1. Победители и призёры Олимпиады определяются на основе итогового рейтинга баллов отдельно по каждой параллели (7–11 классы).",
        "5.2. Участники, занявшие I, II и III места, награждаются электронными Дипломами I, II и III степени.",
        "5.3. Все участники, успешно прошедшие отборочный этап, получают Сертификаты участника."
      ] }
    ]
  },
  "faq": [
    { "q": "Сколько стоит участие?", "a": "Нисколько. Участие в олимпиаде полностью бесплатное." },
    { "q": "Кто может участвовать?", "a": "Учащиеся 7–11 классов любых школ Кыргызской Республики." },
    { "q": "Как проходит I этап?", "a": "Это онлайн-тест на 45 минут. 15 января 2027 года его можно начать в любое удобное время с 10:00 до 18:00." },
    { "q": "Когда придут доступы к тесту?", "a": "12 января 2027 года — на e-mail, указанный при регистрации." },
    { "q": "Что нужно для участия?", "a": "Любое устройство с интернетом: компьютер, ноутбук, планшет или смартфон." },
    { "q": "Можно зарегистрировать двоих на один e-mail?", "a": "Нет. На один адрес электронной почты регистрируется только один участник." },
    { "q": "Когда финал и как в него попасть?", "a": "Финал — 13 февраля 2027 года с 12:00 до 15:00. Списки прошедших по итогам I этапа опубликуют 18 января." },
    { "q": "Что получат участники?", "a": "Победители и призёры — электронные дипломы I, II и III степени, все прошедшие отборочный этап — сертификаты участника." }
  ],
  "team": {
    "orgTitle": "Организационный комитет",
    "orgDesc": "Отвечает за организацию, техническое и координационное обеспечение олимпиады.",
    "juryTitle": "Научно-методический совет (жюри)",
    "juryDesc": "Разрабатывает задания и критерии оценивания, проверяет работы и рассматривает апелляции.",
    "roles": {
      "chairOrg": { "title": "Председатель оргкомитета", "detail": "Главный редактор Young Medical Journal (YMJ)" },
      "deputy": { "title": "Заместитель председателя", "detail": "Представитель партнёрского лицея" },
      "secretary": { "title": "Ответственный секретарь", "detail": "Член редакции журнала YMJ" },
      "it": { "title": "Координатор по IT и платформе", "detail": "Администратор онлайн-платформы" },
      "juryChair": { "title": "Председатель жюри", "detail": "" },
      "expertGeneral": { "title": "Эксперт по общей биологии", "detail": "" },
      "expertAnatomy": { "title": "Эксперт по анатомии и физиологии", "detail": "" },
      "expertGenetics": { "title": "Эксперт по генетике и экологии", "detail": "" }
    }
  },
  "contacts": {
    "email": "E-mail",
    "phone": "Телефон / WhatsApp",
    "telegram": "Telegram",
    "instagram": "Instagram",
    "journal": "Журнал YMJ",
    "soon": "Контакты оргкомитета скоро появятся здесь."
  },
  "footer": {
    "organizer": "Организатор — Young Medical Journal (YMJ)",
    "rights": "© 2026 Всекыргызстанская олимпиада по биологии"
  },
  "form": {
    "title": "Регистрация участника",
    "intro": "Каждый участник регистрируется сам, на свой e-mail. Заполнение займёт пару минут.",
    "lastName": "Фамилия",
    "firstName": "Имя",
    "patronymic": "Отчество (если есть)",
    "nameHint": "Полностью, как в документе",
    "grade": "Класс",
    "region": "Область / город",
    "district": "Город / район",
    "school": "Школа",
    "schoolHint": "Полное название, например «Школа-гимназия №5»",
    "email": "E-mail",
    "emailHint": "На него 12 января придут доступы к тесту",
    "phone": "Телефон (WhatsApp)",
    "phoneHint": "+996 и 9 цифр",
    "mentor": "Ф.И.О. учителя / наставника по биологии (по желанию)",
    "select": "Выберите",
    "consent": "Я (или мой родитель / законный представитель) согласен на обработку персональных данных для участия в олимпиаде",
    "submit": "Отправить заявку",
    "sending": "Отправляем…",
    "successTitle": "Заявка принята!",
    "successBefore": "12 января 2027 года на",
    "successAfter": "придут доступы к тестовой системе. I этап — 15 января, 10:00–18:00.",
    "beforeTitle": "Регистрация скоро откроется",
    "beforeText": "Регистрация откроется 15 декабря 2026 года и продлится до 10 января 2027 года.",
    "closedTitle": "Регистрация закрыта",
    "closedText": "Регистрация завершилась 10 января 2027 года. Следите за графиком олимпиады.",
    "backHome": "На главную",
    "errors": {
      "required": "Заполните это поле",
      "email": "Проверьте адрес e-mail",
      "phone": "Номер в формате +996 и 9 цифр",
      "choice": "Выберите вариант из списка",
      "consent": "Нужно согласие на обработку данных",
      "duplicate": "Этот e-mail уже зарегистрирован. На один e-mail — один участник.",
      "closed": "Регистрация сейчас закрыта.",
      "invalid": "Проверьте поля формы и попробуйте ещё раз.",
      "network": "Не удалось отправить заявку. Проверьте интернет и попробуйте ещё раз или напишите оргкомитету."
    }
  }
}
```

- [ ] **Step 2: `src/i18n/kg.json`** (черновой перевод — владелец проверит)

```json
{
  "meta": {
    "siteName": "Биология боюнча бүткүл кыргызстандык олимпиада",
    "description": "7–11-класстардын окуучулары үчүн биология боюнча бүткүл кыргызстандык онлайн-олимпиада. Катышуу акысыз. Каттоо, график, жобо жана команда."
  },
  "nav": { "schedule": "График", "rules": "Жобо", "team": "Команда", "contacts": "Байланыш", "register": "Каттоо", "menu": "Меню" },
  "hero": {
    "kicker": "Young Medical Journal · 2026–2027",
    "title": "Биология боюнча бүткүл кыргызстандык онлайн-олимпиада",
    "tags": ["Онлайн", "7–11-класстар", "Акысыз", "2027-жыл, январь–февраль"],
    "countdownTo": "Окуяга чейин",
    "days": "күн",
    "hours": "саат",
    "minutes": "мүн",
    "seconds": "сек",
    "cta": "Катталуу",
    "ctaBefore": "Каттоо 15-декабрда ачылат",
    "ctaClosed": "Каттоо жабылды",
    "more": "Графикти көрүү"
  },
  "sections": { "specimen": "Препарат №", "schedule": "Олимпиаданын графиги", "rules": "Жобо жана эрежелер", "faq": "Көп берилүүчү суроолор", "team": "Биздин команда", "contacts": "Байланыш" },
  "schedule": {
    "registration": { "title": "Каттоонун башталышы", "date": "2026-ж. 15-декабрь – 2027-ж. 10-январь", "desc": "Сайтта онлайн-анкетаны толтуруу." },
    "instructions": { "title": "Нускамаларды жарыялоо", "date": "2027-ж. 12-январь", "desc": "Тест системасына кирүү маалыматтарын жөнөтүү жана байланышты текшерүү." },
    "stage1": { "title": "I этап (тандоо)", "date": "2027-ж. 15-январь, 10:00–18:00", "desc": "45 мүнөттүк онлайн-тест. Көрсөтүлгөн убакыт аралыгында каалаган учурда тапшырса болот." },
    "stage1Results": { "title": "I этаптын жыйынтыгы", "date": "2027-ж. 18-январь", "desc": "II этапка өткөндөрдүн тизмесин жарыялоо." },
    "stage1Summary": { "title": "I этаптын жыйынтыгын чыгаруу", "date": "2027-ж. 19-январь", "desc": "Жеңүүчүлөрдү жарыялоо, дипломдорду жана сертификаттарды жөнөтүү." },
    "stage2": { "title": "II этап (финал)", "date": "2027-ж. 13-февраль, 12:00–15:00", "desc": "Изилдөө маселелерин жана аналитикалык кейстерди бир убакта чечүү. Финалдын жыйынтыгын жарыялоо күнү кийинчерээк такталат." }
  },
  "rules": {
    "cards": [
      { "title": "Ким катыша алат", "text": "Кыргыз Республикасындагы мектептердин 7, 8, 9, 10 жана 11-класстарынын окуучулары." },
      { "title": "Акысыз", "text": "Катышуу ыктыярдуу, ачык жана толугу менен акысыз." },
      { "title": "Бир e-mail — бир катышуучу", "text": "Бир электрондук почта дарегине бир гана катышуучу катталат." },
      { "title": "Эмне керек", "text": "Интернетке туташкан түзмөк: компьютер, ноутбук, планшет же смартфон." },
      { "title": "Адилеттүү оюн", "text": "Четтен жардам алууга, байланыш каражаттарын колдонууга жана башка адамдардын жардамына тыюу салынат. Система браузердин өтмөктөрүн которууну каттайт." }
    ],
    "awardsTitle": "Сыйлоо",
    "awards": [
      "Жеңүүчүлөр жана байге ээлери ар бир параллель (7–11-класстар) боюнча өзүнчө жыйынтыктоочу упай рейтинги аркылуу аныкталат.",
      "I, II жана III орундарды ээлегендер I, II жана III даражадагы электрондук дипломдор менен сыйланат.",
      "Тандоо этабынан ийгиликтүү өткөн бардык катышуучулар катышуучунун сертификатын алышат."
    ],
    "fullToggle": "Жобонун толук тексти",
    "pdf": "PDF жүктөп алуу",
    "full": [
      { "title": "1. Жалпы жоболор", "items": [
        "1.1. Ушул Жобо биология боюнча бүткүл кыргызстандык онлайн-олимпиаданы (мындан ары — Олимпиада) уюштуруунун, өткөрүүнүн, уюштуруу-методикалык камсыз кылуунун жана жыйынтыгын чыгаруунун тартибин аныктайт.",
        "1.2. Олимпиаданын уюштуруучусу — академиялык демилгенин уюштуруу комитети жана Башкы редактор Абдирашитов Адилет Омурбекович жетектеген Young Medical Journal (YMJ) илимий журналынын редакциясы.",
        "1.3. Олимпиада Кыргыз Республикасынын жалпы билим берүү уюмдарынын 7, 8, 9, 10 жана 11-класстарынын окуучуларынын арасында өткөрүлөт.",
        "1.4. Олимпиадага катышуу ыктыярдуу, ачык жана толугу менен акысыз."
      ] },
      { "title": "2. Олимпиаданын максаттары жана милдеттери", "items": [
        "2.1. Окуучулардын чыгармачыл жөндөмдөрүн жана биология, медициналык-биологиялык дисциплиналар тармагындагы илимий-изилдөө ишине кызыгуусун аныктоо жана өнүктүрүү.",
        "2.2. Кыргыз Республикасынын бардык аймактарынан чыккан зээндүү балдарды колдоо үчүн шарттарды түзүү.",
        "2.3. Окуучулардын табигый илимдер, биотехнология жана медицина багытында кесип тандоосуна көмөктөшүү."
      ] },
      { "title": "3. Өткөрүү тартиби жана мөөнөттөрү", "items": [
        "3.1. Олимпиада аралыктан (онлайн) форматта эки этап менен өткөрүлөт.",
        "I этап (тандоо туру): биология боюнча мектеп программасынын негизги жана тереңдетилген бөлүмдөрүн билүүгө онлайн-тестирлөө.",
        "II этап (жыйынтыктоочу тур): татаалдыгы жогорулатылган аналитикалык жана илимий-практикалык кейстерди чечүү.",
        "3.2. Олимпиаданы өткөрүү мөөнөтү: 2027-жылдын январь–февралы.",
        "3.3. Турлардан өтүүнүн так графиги жана техникалык регламенти биринчи этап башталганга чейин 14 календардык күндөн кечиктирилбестен Олимпиаданын расмий ресурстарында жарыяланат."
      ] },
      { "title": "4. Уюштуруу комитети жана илимий-методикалык кеңеш", "items": [
        "4.1. Олимпиаданы даярдоону жана өткөрүүнү жетектөө үчүн Уюштуруу комитети түзүлөт.",
        "4.2. Уюштуруу комитетин Төрага — Абдирашитов Адилет Омурбекович жетектейт.",
        "4.3. Олимпиаданын тапшырмаларын түзүү жана эксперттик баалоо, ошондой эле катышуучулардын апелляцияларын кароо Илимий-методикалык кеңешке (Олимпиаданын калыстар тобуна) жүктөлөт."
      ] },
      { "title": "5. Жыйынтык чыгаруу жана сыйлоо", "items": [
        "5.1. Олимпиаданын жеңүүчүлөрү жана байге ээлери ар бир параллель (7–11-класстар) боюнча өзүнчө жыйынтыктоочу упай рейтингинин негизинде аныкталат.",
        "5.2. I, II жана III орундарды ээлеген катышуучулар I, II жана III даражадагы электрондук Дипломдор менен сыйланат.",
        "5.3. Тандоо этабынан ийгиликтүү өткөн бардык катышуучулар Катышуучунун сертификаттарын алышат."
      ] }
    ]
  },
  "faq": [
    { "q": "Катышуу канча турат?", "a": "Эч нерсе турбайт. Олимпиадага катышуу толугу менен акысыз." },
    { "q": "Ким катыша алат?", "a": "Кыргыз Республикасындагы каалаган мектептин 7–11-класстарынын окуучулары." },
    { "q": "I этап кантип өтөт?", "a": "Бул 45 мүнөттүк онлайн-тест. 2027-жылдын 15-январында саат 10:00дөн 18:00гө чейин каалаган убакта баштаса болот." },
    { "q": "Тестке кирүү маалыматтары качан келет?", "a": "2027-жылдын 12-январында — каттоодо көрсөтүлгөн e-mail дарегине." },
    { "q": "Катышуу үчүн эмне керек?", "a": "Интернетке туташкан каалаган түзмөк: компьютер, ноутбук, планшет же смартфон." },
    { "q": "Бир e-mail менен экөөнү каттаса болобу?", "a": "Жок. Бир электрондук почта дарегине бир гана катышуучу катталат." },
    { "q": "Финал качан жана ага кантип өтөт?", "a": "Финал — 2027-жылдын 13-февралында, саат 12:00дөн 15:00гө чейин. I этаптын жыйынтыгы боюнча өткөндөрдүн тизмеси 18-январда жарыяланат." },
    { "q": "Катышуучулар эмне алышат?", "a": "Жеңүүчүлөр жана байге ээлери — I, II жана III даражадагы электрондук дипломдор, тандоо этабынан өткөндөрдүн баары — катышуучунун сертификаттары." }
  ],
  "team": {
    "orgTitle": "Уюштуруу комитети",
    "orgDesc": "Олимпиаданы уюштурууга, техникалык жана координациялык жактан камсыз кылууга жооп берет.",
    "juryTitle": "Илимий-методикалык кеңеш (калыстар тобу)",
    "juryDesc": "Тапшырмаларды жана баалоо критерийлерин иштеп чыгат, иштерди текшерет жана апелляцияларды карайт.",
    "roles": {
      "chairOrg": { "title": "Уюштуруу комитетинин төрагасы", "detail": "Young Medical Journal (YMJ) журналынын башкы редактору" },
      "deputy": { "title": "Төраганын орун басары", "detail": "Өнөктөш лицейдин өкүлү" },
      "secretary": { "title": "Жооптуу катчы", "detail": "YMJ журналынын редакциясынын мүчөсү" },
      "it": { "title": "IT жана платформа боюнча координатор", "detail": "Онлайн-платформанын администратору" },
      "juryChair": { "title": "Калыстар тобунун төрагасы", "detail": "" },
      "expertGeneral": { "title": "Жалпы биология боюнча эксперт", "detail": "" },
      "expertAnatomy": { "title": "Анатомия жана физиология боюнча эксперт", "detail": "" },
      "expertGenetics": { "title": "Генетика жана экология боюнча эксперт", "detail": "" }
    }
  },
  "contacts": {
    "email": "E-mail",
    "phone": "Телефон / WhatsApp",
    "telegram": "Telegram",
    "instagram": "Instagram",
    "journal": "YMJ журналы",
    "soon": "Уюштуруу комитетинин байланыш маалыматтары жакында ушул жерде пайда болот."
  },
  "footer": {
    "organizer": "Уюштуруучу — Young Medical Journal (YMJ)",
    "rights": "© 2026 Биология боюнча бүткүл кыргызстандык олимпиада"
  },
  "form": {
    "title": "Катышуучуну каттоо",
    "intro": "Ар бир катышуучу өзүнүн e-mail дареги менен өзү катталат. Толтуруу эки мүнөттөй убакыт алат.",
    "lastName": "Фамилиясы",
    "firstName": "Аты",
    "patronymic": "Атасынын аты (болсо)",
    "nameHint": "Документтегидей толук жазыңыз",
    "grade": "Класс",
    "region": "Облус / шаар",
    "district": "Шаар / район",
    "school": "Мектеп",
    "schoolHint": "Толук аталышы, мисалы «№5 мектеп-гимназия»",
    "email": "E-mail",
    "emailHint": "12-январда ага тестке кирүү маалыматтары келет",
    "phone": "Телефон (WhatsApp)",
    "phoneHint": "+996 жана 9 сан",
    "mentor": "Биология мугалиминин / насаатчысынын аты-жөнү (каалоо боюнча)",
    "select": "Тандаңыз",
    "consent": "Мен (же ата-энем / мыйзамдуу өкүлүм) олимпиадага катышуу үчүн жеке маалыматтарды иштетүүгө макулмун",
    "submit": "Арызды жөнөтүү",
    "sending": "Жөнөтүлүүдө…",
    "successTitle": "Арыз кабыл алынды!",
    "successBefore": "2027-жылдын 12-январында",
    "successAfter": "дарегине тест системасына кирүү маалыматтары келет. I этап — 15-январь, 10:00–18:00.",
    "beforeTitle": "Каттоо жакында ачылат",
    "beforeText": "Каттоо 2026-жылдын 15-декабрында ачылып, 2027-жылдын 10-январына чейин уланат.",
    "closedTitle": "Каттоо жабылды",
    "closedText": "Каттоо 2027-жылдын 10-январында аяктады. Олимпиаданын графигин көз салып туруңуз.",
    "backHome": "Башкы бетке",
    "errors": {
      "required": "Бул талааны толтуруңуз",
      "email": "E-mail дарегин текшериңиз",
      "phone": "Номер +996 жана 9 сан форматында болушу керек",
      "choice": "Тизмеден тандаңыз",
      "consent": "Маалыматтарды иштетүүгө макулдук керек",
      "duplicate": "Бул e-mail мурун катталган. Бир e-mail — бир катышуучу.",
      "closed": "Каттоо азыр жабык.",
      "invalid": "Форманын талааларын текшерип, кайра аракет кылыңыз.",
      "network": "Арызды жөнөтүү мүмкүн болгон жок. Интернетти текшерип, кайра аракет кылыңыз же уюштуруу комитетине жазыңыз."
    }
  }
}
```

- [ ] **Step 3: `src/i18n/index.ts`**

```ts
import ru from './ru.json';
import kg from './kg.json';

export const langs = ['ru', 'kg'] as const;
export type Lang = (typeof langs)[number];
export type Dict = typeof ru;

const dicts: Record<Lang, Dict> = { ru, kg };

export function t(lang: Lang): Dict {
  return dicts[lang];
}

export function otherLang(lang: Lang): Lang {
  return lang === 'ru' ? 'kg' : 'ru';
}

export function htmlLang(lang: Lang): 'ru' | 'ky' {
  return lang === 'kg' ? 'ky' : 'ru';
}
```

- [ ] **Step 4: `src/data/team.json` и `src/data/contacts.json`**

`src/data/team.json`:
```json
{
  "org": [
    { "name": "Абдирашитов Адилет Омурбекович", "role": "chairOrg", "photo": null },
    { "name": "Лочинбеков Абдулборий", "role": "deputy", "photo": null },
    { "name": "Алимов Алманбет", "role": "secretary", "photo": null },
    { "name": "Урустамбеков Барсбек", "role": "it", "photo": null }
  ],
  "jury": [
    { "name": "Жолдошева Гульнур Хаметовна", "role": "juryChair", "photo": null },
    { "name": "Абдирашитов Адилет", "role": "expertGeneral", "photo": null },
    { "name": "Лочинбеков Абдулборий", "role": "expertAnatomy", "photo": null },
    { "name": "Бектаяр Амиркан", "role": "expertGenetics", "photo": null }
  ]
}
```

`src/data/contacts.json`:
```json
{ "email": null, "phone": null, "telegram": null, "instagram": null, "journal": null }
```

- [ ] **Step 5: Тест целостности контента `tests/content.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import ru from '../src/i18n/ru.json';
import kg from '../src/i18n/kg.json';
import schedule from '../src/data/schedule.json';
import team from '../src/data/team.json';
import regions from '../src/data/regions.json';

function shape(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(shape);
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.keys(v).sort().map((k) => [k, shape((v as Record<string, unknown>)[k])]));
  }
  return typeof v;
}

describe('i18n', () => {
  it('kg has exactly the same structure as ru', () => {
    expect(shape(kg)).toEqual(shape(ru));
  });
  it('every schedule event has texts', () => {
    for (const e of schedule.events) {
      expect(ru.schedule).toHaveProperty(e.id);
      expect(kg.schedule).toHaveProperty(e.id);
    }
  });
  it('every team role has texts', () => {
    for (const m of [...team.org, ...team.jury]) {
      expect(ru.team.roles).toHaveProperty(m.role);
    }
  });
});

describe('regions', () => {
  it('has unique ids and both names', () => {
    expect(new Set(regions.map((r) => r.id)).size).toBe(regions.length);
    for (const r of regions) {
      expect(r.ru.length).toBeGreaterThan(0);
      expect(r.kg.length).toBeGreaterThan(0);
    }
  });
});
```

- [ ] **Step 6: Запустить все тесты**

Run: `npm test`
Expected: PASS (все файлы, включая `content.test.ts`).

- [ ] **Step 7: Commit**

```bash
git add src/i18n src/data/team.json src/data/contacts.json tests/content.test.ts
git commit -m "feat: RU/KG content dictionaries, team and contacts data

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Layout, шапка, подвал, орнамент, тундук, маршруты

**Files:**
- Create: `src/layouts/Layout.astro`, `src/components/Header.astro`, `src/components/Footer.astro`, `src/components/Tunduk.astro`, `src/components/Ornament.astro`, `src/components/SectionTitle.astro`, `src/scripts/reveal.ts`, `src/scripts/menu.ts`
- Modify: `src/pages/[lang]/index.astro` (заменить временную страницу)
- Create: `src/pages/[lang]/register.astro` (временная)

**Interfaces:**
- Consumes: `t`, `otherLang`, `htmlLang`, `langs`, `Lang` из `src/i18n`; `contacts.json`.
- Produces:
  - `<Layout lang={Lang} path={'' | 'register'} title?={string}>` — оборачивает страницу; `path` нужен для ссылки переключения языка.
  - `<Tunduk size={number} class?={string} />` — SVG тундука, цвет = `currentColor`.
  - `<Ornament />` — полоса «кочкор мүйүз» с медальоном-тундуком.
  - `<SectionTitle n={number} title={string} lang={Lang} />` — подпись «Препарат №n» + `h2`.
  - Глобально: `.js` на `<html>` при включённом JS; элементы `.reveal`/`.draw` получают `.is-visible` при появлении.

- [ ] **Step 1: `src/components/Tunduk.astro`**

```astro
---
interface Props { size?: number; class?: string }
const { size = 48, class: className } = Astro.props;
const R = 38;
const bars = [-14, 0, 14].map((k) => {
  const h = Math.sqrt(R * R - k * k).toFixed(2);
  return { k, h };
});
---
<svg class={className} width={size} height={size} viewBox="-50 -50 100 100" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
  <circle r="46" />
  <circle r={R} />
  {bars.map(({ k, h }) => <line x1={-h} y1={k} x2={h} y2={k} />)}
  {bars.map(({ k, h }) => <line x1={k} y1={-h} x2={k} y2={h} />)}
</svg>
```

- [ ] **Step 2: `src/components/Ornament.astro`**

```astro
---
import Tunduk from './Tunduk.astro';
---
<div class="ornament reveal" aria-hidden="true">
  <span class="band"></span>
  <span class="medallion"><Tunduk size={34} /></span>
  <span class="band"></span>
</div>

<style>
  .ornament { display: flex; align-items: center; gap: 12px; width: min(1120px, 100% - 32px); margin: 0 auto; }
  .band { flex: 1; height: 28px; background: url(/ornament/kochkor.svg) repeat-x center; }
  .medallion { color: var(--gold); display: grid; place-items: center; }
</style>
```

- [ ] **Step 3: `src/components/SectionTitle.astro`**

```astro
---
import { t, type Lang } from '../i18n';
interface Props { n: number; title: string; lang: Lang }
const { n, title, lang } = Astro.props;
const d = t(lang);
---
<div class="section-title reveal">
  <p class="specimen">{d.sections.specimen}{n}</p>
  <h2>{title}</h2>
</div>

<style>
  .section-title { margin-bottom: 36px; }
  .specimen {
    display: inline-block; margin: 0 0 10px; padding: 4px 12px;
    border: 1.5px dashed var(--green-2); border-radius: 6px;
    font: 600 13px/1.4 var(--font-body); letter-spacing: 0.08em; text-transform: uppercase; color: var(--green-2);
    background: rgba(255, 255, 255, 0.7); transform: rotate(-1.5deg);
  }
</style>
```

- [ ] **Step 4: `src/scripts/reveal.ts` и `src/scripts/menu.ts`**

`src/scripts/reveal.ts`:
```ts
const els = document.querySelectorAll<HTMLElement>('.reveal, .draw');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (reduce || !('IntersectionObserver' in window)) {
  els.forEach((el) => el.classList.add('is-visible'));
} else {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.15 },
  );
  els.forEach((el) => io.observe(el));
}
```

`src/scripts/menu.ts`:
```ts
const btn = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const nav = document.querySelector<HTMLElement>('[data-menu]');

if (btn && nav) {
  const set = (open: boolean) => {
    btn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => set(false)));
}
```

- [ ] **Step 5: `src/components/Header.astro`**

```astro
---
import { t, otherLang, type Lang } from '../i18n';
interface Props { lang: Lang; path: string }
const { lang, path } = Astro.props;
const d = t(lang);
const base = `/${lang}/`;
const anchor = (id: string) => (path === '' ? `#${id}` : `${base}#${id}`);
const other = otherLang(lang);
---
<header class="site-header">
  <div class="container inner">
    <a class="brand" href={base}><img src="/logo.png" alt={d.meta.siteName} width="1969" height="799" /></a>
    <button class="burger" type="button" aria-expanded="false" aria-controls="site-nav" data-menu-toggle>
      <span class="visually-hidden">{d.nav.menu}</span><span class="bar"></span>
    </button>
    <nav id="site-nav" class="nav" data-menu>
      <a href={anchor('schedule')}>{d.nav.schedule}</a>
      <a href={anchor('rules')}>{d.nav.rules}</a>
      <a href={anchor('team')}>{d.nav.team}</a>
      <a href={anchor('contacts')}>{d.nav.contacts}</a>
      <a class="lang" href={`/${other}/${path}`} hreflang={other === 'kg' ? 'ky' : 'ru'}>{other.toUpperCase()}</a>
      <a class="btn btn-gold btn-sm" href={`${base}register`}>{d.nav.register}</a>
    </nav>
  </div>
</header>

<style>
  .site-header {
    position: sticky; top: 0; z-index: 50;
    background: rgba(246, 243, 234, 0.9); backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--line);
  }
  .inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 72px; }
  .brand img { display: block; height: 52px; width: auto; mix-blend-mode: multiply; }
  .nav { display: flex; align-items: center; gap: 22px; }
  .nav a:not(.btn) { text-decoration: none; font-weight: 600; color: var(--ink); }
  .nav a:not(.btn):hover { color: var(--green-2); }
  .lang { border: 1.5px solid var(--green); border-radius: 8px; padding: 4px 10px; font-size: 14px; }
  .burger { display: none; background: none; border: 0; width: 44px; height: 44px; cursor: pointer; position: relative; }
  .bar, .bar::before, .bar::after {
    position: absolute; left: 10px; width: 24px; height: 2px; background: var(--green); content: '';
  }
  .bar { top: 21px; }
  .bar::before { top: -7px; left: 0; }
  .bar::after { top: 7px; left: 0; }

  @media (max-width: 860px) {
    .burger { display: block; }
    .brand img { height: 42px; }
    .nav {
      position: absolute; top: 72px; left: 0; right: 0; flex-direction: column; align-items: stretch; gap: 0;
      padding: 8px 16px 20px; background: var(--paper); border-bottom: 1px solid var(--line);
      display: none;
    }
    .nav.open { display: flex; }
    .nav a:not(.btn) { padding: 12px 0; border-bottom: 1px solid var(--line); }
    .nav .lang { align-self: flex-start; margin: 12px 0; border-bottom: 1.5px solid var(--green); }
  }
</style>
```

- [ ] **Step 6: `src/components/Footer.astro`**

```astro
---
import { t, type Lang } from '../i18n';
import Ornament from './Ornament.astro';
interface Props { lang: Lang }
const { lang } = Astro.props;
const d = t(lang);
---
<footer class="site-footer">
  <Ornament />
  <div class="container inner">
    <img src="/logo.png" alt={d.meta.siteName} width="1969" height="799" />
    <div>
      <p class="org">{d.footer.organizer}</p>
      <p class="rights">{d.footer.rights}</p>
    </div>
  </div>
</footer>

<style>
  .site-footer { padding: 24px 0 40px; }
  .inner { display: flex; align-items: center; justify-content: space-between; gap: 24px; flex-wrap: wrap; margin-top: 24px; }
  img { height: 56px; width: auto; mix-blend-mode: multiply; }
  .org { font-weight: 600; margin: 0 0 4px; }
  .rights { color: var(--muted); font-size: 14px; margin: 0; }
</style>
```

- [ ] **Step 7: `src/layouts/Layout.astro`**

```astro
---
import '../styles/global.css';
import Header from '../components/Header.astro';
import Footer from '../components/Footer.astro';
import { t, htmlLang, type Lang } from '../i18n';
interface Props { lang: Lang; path: string; title?: string }
const { lang, path, title } = Astro.props;
const d = t(lang);
const fullTitle = title ? `${title} — ${d.meta.siteName}` : d.meta.siteName;
---
<!doctype html>
<html lang={htmlLang(lang)}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{fullTitle}</title>
    <meta name="description" content={d.meta.description} />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="alternate" hreflang="ru" href={`/ru/${path}`} />
    <link rel="alternate" hreflang="ky" href={`/kg/${path}`} />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Exo+2:wght@700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <script is:inline>document.documentElement.classList.add('js');</script>
  </head>
  <body>
    <Header lang={lang} path={path} />
    <main><slot /></main>
    <Footer lang={lang} />
    <script>
      import '../scripts/reveal';
      import '../scripts/menu';
    </script>
  </body>
</html>
```

- [ ] **Step 8: Страницы-маршруты**

`src/pages/[lang]/index.astro`:
```astro
---
import Layout from '../../layouts/Layout.astro';
import Ornament from '../../components/Ornament.astro';
import { langs, type Lang } from '../../i18n';

export function getStaticPaths() {
  return langs.map((lang) => ({ params: { lang } }));
}
const lang = Astro.params.lang as Lang;
---
<Layout lang={lang} path="">
  <Ornament />
</Layout>
```

`src/pages/[lang]/register.astro`:
```astro
---
import Layout from '../../layouts/Layout.astro';
import { langs, t, type Lang } from '../../i18n';

export function getStaticPaths() {
  return langs.map((lang) => ({ params: { lang } }));
}
const lang = Astro.params.lang as Lang;
const d = t(lang);
---
<Layout lang={lang} path="register" title={d.form.title}>
  <section class="section container"><h1>{d.form.title}</h1></section>
</Layout>
```

- [ ] **Step 9: Сборка и просмотр**

Run: `npm run build`
Expected: `Complete!`, страницы `ru/index.html`, `kg/index.html`, `ru/register/index.html`, `kg/register/index.html`.

Запустить превью (`preview_start` с `{ name: "astro-dev" }`), открыть `/ru/` и `/kg/`: логотип без белого фона, на фоне видна сетка-соты, переключатель RU/KG ведёт на соседний язык, на ширине 375px бургер открывает меню. В `/kg/` заголовки с ң/ө/ү рисуются шрифтом Exo 2 (проверить `document.fonts.check('800 20px "Exo 2"', 'ңөү')` → `true`).

- [ ] **Step 10: Commit**

```bash
git add src/layouts src/components src/scripts src/pages
git commit -m "feat: base layout, header with RU/KG switch, footer, ornaments

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Hero — обратный отсчёт, CTA регистрации, линза-тундук

**Files:**
- Create: `src/components/Hero.astro`, `src/scripts/countdown.ts`, `src/scripts/registration-cta.ts`, `src/scripts/lens.ts`
- Modify: `src/pages/[lang]/index.astro`

**Interfaces:**
- Consumes: `nextEvent`, `splitDuration`, `registrationStatus`, `ScheduleEvent` (Task 2); `schedule.json`; `Tunduk` (Task 6); `t`.
- Produces: `<Hero lang={Lang} />`; DOM-контракты: `[data-countdown]` с `data-events`, `data-titles`; `[data-reg-cta]` с `data-before`, `data-closed`; `[data-lens]` на секции.

- [ ] **Step 1: `src/scripts/countdown.ts`**

```ts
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
```

- [ ] **Step 2: `src/scripts/registration-cta.ts`**

```ts
import schedule from '../data/schedule.json';
import { registrationStatus } from '../lib/schedule';

const force = import.meta.env.PUBLIC_REG_FORCE_OPEN === 'true';
const status = force ? 'open' : registrationStatus(schedule.registration, new Date());

if (status !== 'open') {
  document.querySelectorAll<HTMLAnchorElement>('[data-reg-cta]').forEach((a) => {
    const text = status === 'before' ? a.dataset.before : a.dataset.closed;
    if (text) a.textContent = text;
    a.removeAttribute('href');
    a.setAttribute('aria-disabled', 'true');
  });
}
```

- [ ] **Step 3: `src/scripts/lens.ts`**

```ts
const hero = document.querySelector<HTMLElement>('[data-lens]');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (hero && finePointer && !reduce) {
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--lx', `${e.clientX - r.left}px`);
    hero.style.setProperty('--ly', `${e.clientY - r.top}px`);
    hero.classList.add('lens-on');
  });
  hero.addEventListener('pointerleave', () => hero.classList.remove('lens-on'));
}
```

- [ ] **Step 4: `src/components/Hero.astro`**

```astro
---
import Tunduk from './Tunduk.astro';
import schedule from '../data/schedule.json';
import { t, type Lang } from '../i18n';
interface Props { lang: Lang }
const { lang } = Astro.props;
const d = t(lang);
const titles = Object.fromEntries(
  schedule.events.map((e) => [e.id, d.schedule[e.id as keyof typeof d.schedule].title]),
);
const R = 70;
const bars = [-24, 0, 24].map((k) => ({ k, h: Math.sqrt(R * R - k * k).toFixed(2) }));
---
<section class="hero" data-lens>
  <div class="cells" aria-hidden="true">
    <svg width="100%" height="100%">
      <defs>
        <pattern id="hero-cells" width="180" height="180" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#5B7F2A" stroke-width="1.5">
            <ellipse cx="40" cy="45" rx="28" ry="22" /><circle cx="46" cy="42" r="8" fill="#5B7F2A" fill-opacity=".35" />
            <ellipse cx="130" cy="60" rx="20" ry="26" /><circle cx="126" cy="66" r="6" fill="#5B7F2A" fill-opacity=".35" />
            <ellipse cx="90" cy="135" rx="32" ry="20" /><circle cx="98" cy="132" r="7" fill="#5B7F2A" fill-opacity=".35" />
            <circle cx="155" cy="150" r="9" />
            <path d="M155 137v-5M155 163v5M142 150h-5M168 150h5M146 141l-4-4M164 159l4 4M164 141l4-4M146 159l-4 4" />
            <path d="M8 118c8-6 14 6 22 0s14 6 22 0" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="#E9EFD9" />
      <rect width="100%" height="100%" fill="url(#hero-cells)" />
    </svg>
  </div>
  <div class="lens-ring" aria-hidden="true"><Tunduk size={200} /></div>

  <div class="container inner">
    <div class="text reveal">
      <p class="kicker">{d.hero.kicker}</p>
      <h1>{d.hero.title}</h1>
      <ul class="tags">{d.hero.tags.map((tag) => <li>{tag}</li>)}</ul>

      <div class="countdown" data-countdown data-events={JSON.stringify(schedule.events)} data-titles={JSON.stringify(titles)} hidden>
        <Tunduk size={44} class="countdown-icon" />
        <div>
          <p class="countdown-label">{d.hero.countdownTo} «<strong data-countdown-title></strong>»</p>
          <p class="countdown-value">
            <span data-unit="days">00</span> {d.hero.days}
            <span data-unit="hours">00</span> {d.hero.hours}
            <span data-unit="minutes">00</span> {d.hero.minutes}
            <span data-unit="seconds">00</span> {d.hero.seconds}
          </p>
        </div>
      </div>

      <div class="actions">
        <a class="btn btn-gold" href={`/${lang}/register`} data-reg-cta data-before={d.hero.ctaBefore} data-closed={d.hero.ctaClosed}>{d.hero.cta}</a>
        <a class="btn" href="#schedule">{d.hero.more}</a>
      </div>
    </div>

    <div class="emblem draw" aria-hidden="true">
      <svg viewBox="0 0 300 300" fill="none" stroke="#2F4A12" stroke-linejoin="miter">
        <path pathLength="1" stroke-width="7" d="M150 12 270 81v138L150 288 30 219V81Z" />
        <path pathLength="1" stroke-width="3" d="M150 34 251 92v116L150 266 49 208V92Z" />
        <g transform="translate(150 150)" stroke="#C9971C" stroke-width="3">
          <circle pathLength="1" r="78" />
          <circle pathLength="1" r={R} />
          {bars.map(({ k, h }) => <path pathLength="1" d={`M${-h} ${k}H${h}`} />)}
          {bars.map(({ k, h }) => <path pathLength="1" d={`M${k} ${-h}V${h}`} />)}
        </g>
      </svg>
    </div>
  </div>
</section>

<script>
  import '../scripts/countdown';
  import '../scripts/registration-cta';
  import '../scripts/lens';
</script>

<style>
  .hero { position: relative; overflow: hidden; padding: 72px 0 96px; --lx: 50%; --ly: 50%; }
  .cells {
    position: absolute; inset: 0; pointer-events: none;
    clip-path: circle(0px at var(--lx) var(--ly)); transition: clip-path 0.25s ease;
  }
  .hero.lens-on .cells { clip-path: circle(92px at var(--lx) var(--ly)); }
  .lens-ring {
    position: absolute; left: 0; top: 0; z-index: 1; pointer-events: none; color: var(--gold);
    transform: translate(calc(var(--lx) - 100px), calc(var(--ly) - 100px));
    opacity: 0; transition: opacity 0.25s;
  }
  .hero.lens-on .lens-ring { opacity: 0.9; }
  .inner { position: relative; z-index: 2; display: grid; grid-template-columns: 1.35fr 1fr; gap: 40px; align-items: center; }
  .kicker { font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--green-2); font-size: 14px; }
  .tags { list-style: none; padding: 0; margin: 0 0 24px; display: flex; flex-wrap: wrap; gap: 8px; }
  .tags li { border: 1.5px solid var(--green-2); border-radius: 999px; padding: 4px 14px; font-weight: 600; font-size: 14px; background: rgba(255, 255, 255, 0.6); }
  .countdown { display: flex; gap: 14px; align-items: center; margin: 0 0 28px; padding: 14px 18px; border: 1px dashed var(--green-2); border-radius: var(--radius); background: rgba(255, 255, 255, 0.65); width: fit-content; }
  .countdown[hidden] { display: none; }
  .countdown :global(.countdown-icon) { color: var(--gold); flex: none; }
  .countdown-label { margin: 0; font-size: 14px; color: var(--muted); }
  .countdown-value { margin: 0; font: 800 22px/1.3 var(--font-head); color: var(--green); }
  .countdown-value span { font-variant-numeric: tabular-nums; }
  .actions { display: flex; flex-wrap: wrap; gap: 12px; }
  .emblem svg { width: 100%; max-width: 340px; display: block; margin-inline: auto; }

  @media (max-width: 860px) {
    .hero { padding: 40px 0 56px; }
    .inner { grid-template-columns: 1fr; }
    .emblem { order: -1; }
    .emblem svg { max-width: 180px; }
  }
</style>
```

- [ ] **Step 5: Подключить на главной**

`src/pages/[lang]/index.astro` — заменить тело `Layout`:
```astro
---
import Layout from '../../layouts/Layout.astro';
import Ornament from '../../components/Ornament.astro';
import Hero from '../../components/Hero.astro';
import { langs, type Lang } from '../../i18n';

export function getStaticPaths() {
  return langs.map((lang) => ({ params: { lang } }));
}
const lang = Astro.params.lang as Lang;
---
<Layout lang={lang} path="">
  <Hero lang={lang} />
  <Ornament />
</Layout>
```

- [ ] **Step 6: Проверка в браузере**

Run: `npm run build` → `Complete!`.
В превью `/ru/`: отсчёт «До события «Старт регистрации»» тикает каждую секунду; кнопка показывает «Регистрация откроется 15 декабря» и неактивна (сегодня до 15.12.2026); при наведении мыши в hero появляется линза с клетками и золотой тундук-кольцо; эмблема «прорисовывается». В режиме `resize_window` mobile линзы нет, эмблема над текстом. Консоль без ошибок.

- [ ] **Step 7: Commit**

```bash
git add src/components/Hero.astro src/scripts/countdown.ts src/scripts/registration-cta.ts src/scripts/lens.ts src/pages/[lang]/index.astro
git commit -m "feat: hero with countdown, registration CTA state and microscope lens

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Раздел «График» со спиралью ДНК

**Files:**
- Create: `src/components/Schedule.astro`, `src/scripts/schedule-section.ts`
- Modify: `src/pages/[lang]/index.astro`

**Interfaces:**
- Consumes: `eventStates`, `ScheduleEvent` (Task 2); `strandPath`, `rungs` (Task 4); `SectionTitle`, `Tunduk` (Task 6).
- Produces: `<Schedule lang={Lang} />` с `id="schedule"`; DOM: `[data-schedule]` с `data-events`, `li[data-event-id]` получают `data-state`; `svg[data-helix]`.

- [ ] **Step 1: `src/scripts/schedule-section.ts`**

```ts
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
```

- [ ] **Step 2: `src/components/Schedule.astro`**

```astro
---
import SectionTitle from './SectionTitle.astro';
import Tunduk from './Tunduk.astro';
import schedule from '../data/schedule.json';
import { t, type Lang } from '../i18n';
interface Props { lang: Lang }
const { lang } = Astro.props;
const d = t(lang);
const items = schedule.events.map((e) => ({ ...e, text: d.schedule[e.id as keyof typeof d.schedule] }));
---
<section id="schedule" class="section">
  <div class="container">
    <SectionTitle n={1} title={d.sections.schedule} lang={lang} />
    <div class="helix-wrap">
      <svg class="helix" data-helix aria-hidden="true"></svg>
      <ol class="events" data-schedule data-events={JSON.stringify(schedule.events)}>
        {items.map((e) => (
          <li class="event reveal" data-event-id={e.id}>
            <span class="marker"><Tunduk size={30} /></span>
            <div class="card">
              <p class="date">{e.text.date}</p>
              <h3>{e.text.title}</h3>
              <p class="desc">{e.text.desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  </div>
</section>

<script>
  import '../scripts/schedule-section';
</script>

<style>
  .helix-wrap { --hw: 84px; --gap: 28px; position: relative; }
  .helix { position: absolute; left: 0; top: 0; bottom: 0; width: var(--hw); height: 100%; }
  .helix :global(.strand) { fill: none; stroke: var(--green); stroke-width: 3; stroke-linecap: round; }
  .helix :global(.strand.back) { stroke: var(--green-2); }
  .helix :global(.rung) { stroke: var(--gold); stroke-width: 2; stroke-dasharray: 3 4; }
  .events { list-style: none; margin: 0; padding: 0 0 0 calc(var(--hw) + var(--gap)); display: grid; gap: 22px; }
  .event { position: relative; }
  .marker {
    position: absolute; top: 18px; left: calc(-1 * (var(--gap) + var(--hw) / 2) - 15px);
    color: var(--green); background: var(--paper); border-radius: 50%; display: grid; place-items: center;
  }
  .date { margin: 0 0 4px; font-weight: 700; color: var(--green-2); }
  .desc { margin: 0; }
  .event[data-state='past'] { opacity: 0.55; }
  .event[data-state='current'] .card { border: 2px solid var(--gold); box-shadow: 0 6px 24px rgba(201, 151, 28, 0.18); }
  .event[data-state='current'] .marker { color: var(--gold); }

  @media (max-width: 600px) {
    .helix-wrap { --hw: 52px; --gap: 16px; }
  }
</style>
```

- [ ] **Step 3: Подключить**

В `src/pages/[lang]/index.astro` добавить импорт `import Schedule from '../../components/Schedule.astro';` и после `<Hero lang={lang} />` разместить:
```astro
  <Ornament />
  <Schedule lang={lang} />
```
(удалить одиночный `<Ornament />`, оставшийся после Hero, чтобы между Hero и графиком был ровно один орнамент).

- [ ] **Step 4: Проверка**

Run: `npm run build` → `Complete!`.
В превью: 6 событий; «Старт регистрации» в золотой рамке (`data-state="current"`), остальные `upcoming`; спираль рисуется слева на всю высоту, тундуки-маркеры лежат на её оси; при прокрутке спираль «закручивается». На 375px карточки не вылезают за экран, горизонтального скролла нет (`document.documentElement.scrollWidth === innerWidth`).

- [ ] **Step 5: Commit**

```bash
git add src/components/Schedule.astro src/scripts/schedule-section.ts src/pages/[lang]/index.astro
git commit -m "feat: schedule section with scroll-driven DNA helix

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: «Положение и правила» + FAQ

**Files:**
- Create: `src/components/Rules.astro`, `src/components/Faq.astro`
- Modify: `src/pages/[lang]/index.astro`

**Interfaces:**
- Consumes: `t`, `SectionTitle`.
- Produces: `<Rules lang={Lang} />` с `id="rules"` (содержит `<Faq>`); `<Faq lang={Lang} />`. Кнопка PDF выводится только если существует `public/polozhenie.pdf`.

- [ ] **Step 1: `src/components/Faq.astro`**

```astro
---
import { t, type Lang } from '../i18n';
interface Props { lang: Lang }
const { lang } = Astro.props;
const d = t(lang);
---
<div class="faq">
  <h3 class="faq-title reveal">{d.sections.faq}</h3>
  {d.faq.map((item) => (
    <details class="item reveal">
      <summary>{item.q}</summary>
      <p>{item.a}</p>
    </details>
  ))}
</div>

<style>
  .faq { margin-top: 48px; display: grid; gap: 10px; }
  .faq-title { font-size: 1.5rem; }
  .item { border: 1px solid var(--line); border-radius: var(--radius); background: rgba(255, 255, 255, 0.6); padding: 0 18px; }
  summary { cursor: pointer; padding: 16px 28px 16px 0; font-weight: 600; list-style: none; position: relative; }
  summary::-webkit-details-marker { display: none; }
  summary::after { content: '+'; position: absolute; right: 0; top: 12px; font: 800 22px/1 var(--font-head); color: var(--gold); }
  .item[open] summary::after { content: '−'; }
  .item p { margin: 0 0 16px; }
</style>
```

- [ ] **Step 2: `src/components/Rules.astro`**

```astro
---
import { existsSync } from 'node:fs';
import SectionTitle from './SectionTitle.astro';
import Faq from './Faq.astro';
import { t, type Lang } from '../i18n';
interface Props { lang: Lang }
const { lang } = Astro.props;
const d = t(lang);
const hasPdf = existsSync('public/polozhenie.pdf');
---
<section id="rules" class="section">
  <div class="container">
    <SectionTitle n={2} title={d.sections.rules} lang={lang} />

    <ul class="cards">
      {d.rules.cards.map((c) => (
        <li class="card reveal">
          <h3>{c.title}</h3>
          <p>{c.text}</p>
        </li>
      ))}
    </ul>

    <div class="awards card reveal">
      <h3>{d.rules.awardsTitle}</h3>
      <ul>{d.rules.awards.map((a) => <li>{a}</li>)}</ul>
    </div>

    <details class="full reveal">
      <summary class="btn">{d.rules.fullToggle}</summary>
      <div class="full-body card">
        {d.rules.full.map((s) => (
          <section>
            <h3>{s.title}</h3>
            {s.items.map((i) => <p>{i}</p>)}
          </section>
        ))}
      </div>
    </details>
    {hasPdf && <a class="btn pdf" href="/polozhenie.pdf" download>{d.rules.pdf}</a>}

    <Faq lang={lang} />
  </div>
</section>

<style>
  .cards { list-style: none; padding: 0; margin: 0 0 24px; display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; }
  .cards .card { position: relative; background: rgba(255, 255, 255, 0.6) url(/ornament/curl.svg) no-repeat right 10px top 10px; }
  .cards p { margin: 0; }
  .awards { border: 2px solid var(--gold); margin-bottom: 24px; }
  .awards ul { margin: 0; padding-left: 20px; }
  .awards li + li { margin-top: 6px; }
  .full summary { list-style: none; }
  .full summary::-webkit-details-marker { display: none; }
  .full-body { margin-top: 16px; }
  .full-body section + section { margin-top: 18px; }
  .pdf { margin-top: 12px; }
</style>
```

- [ ] **Step 3: Подключить**

В `src/pages/[lang]/index.astro` импортировать `Rules` и добавить после `<Schedule lang={lang} />`:
```astro
  <Ornament />
  <Rules lang={lang} />
```

- [ ] **Step 4: Проверка**

Run: `npm run build` → `Complete!`.
В превью: 5 карточек правил с золотым завитком в углу, блок «Награждение» в золотой рамке, «Положение полностью» раскрывает 5 разделов, кнопки «Скачать PDF» нет (файла нет), 8 вопросов FAQ открываются/закрываются. То же на `/kg/`.

- [ ] **Step 5: Commit**

```bash
git add src/components/Rules.astro src/components/Faq.astro src/pages/[lang]/index.astro
git commit -m "feat: rules, awards, full regulation and FAQ section

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: «Наша команда» и «Контакты»

**Files:**
- Create: `src/components/Team.astro`, `src/components/Contacts.astro`
- Modify: `src/pages/[lang]/index.astro`

**Interfaces:**
- Consumes: `team.json`, `contacts.json`, `initials` (Task 4), `t`, `SectionTitle`.
- Produces: `<Team lang={Lang} />` с `id="team"`, `<Contacts lang={Lang} />` с `id="contacts"`.

- [ ] **Step 1: `src/components/Team.astro`**

```astro
---
import SectionTitle from './SectionTitle.astro';
import team from '../data/team.json';
import { initials } from '../lib/text';
import { t, type Lang } from '../i18n';
interface Props { lang: Lang }
const { lang } = Astro.props;
const d = t(lang);
const role = (key: string) => d.team.roles[key as keyof typeof d.team.roles];
const groups = [
  { title: d.team.orgTitle, desc: d.team.orgDesc, members: team.org },
  { title: d.team.juryTitle, desc: d.team.juryDesc, members: team.jury },
];
---
<section id="team" class="section">
  <div class="container">
    <SectionTitle n={3} title={d.sections.team} lang={lang} />
    {groups.map((g) => (
      <div class="group">
        <h3 class="group-title reveal">{g.title}</h3>
        <p class="group-desc reveal">{g.desc}</p>
        <ul class="members">
          {g.members.map((m) => (
            <li class="member reveal">
              <div class="hex-frame">
                <div class="hex">
                  {m.photo ? <img src={m.photo} alt={m.name} loading="lazy" /> : <span>{initials(m.name)}</span>}
                </div>
              </div>
              <p class="name">{m.name}</p>
              <p class="role">{role(m.role).title}</p>
              {role(m.role).detail && <p class="detail">{role(m.role).detail}</p>}
            </li>
          ))}
        </ul>
      </div>
    ))}
  </div>
</section>

<style>
  .group + .group { margin-top: 48px; }
  .group-title { font-size: 1.4rem; margin-bottom: 4px; }
  .group-desc { color: var(--muted); margin-bottom: 24px; }
  .members { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 28px 20px; }
  .member { text-align: center; }
  .hex-frame {
    width: 132px; aspect-ratio: 0.866; margin: 0 auto 14px; padding: 5px; background: var(--gold);
    clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  }
  .hex {
    width: 100%; height: 100%; display: grid; place-items: center; background: var(--green);
    clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  }
  .hex img { width: 100%; height: 100%; object-fit: cover; }
  .hex span { font: 800 34px/1 var(--font-head); color: var(--paper); }
  .name { font-weight: 700; margin: 0 0 4px; }
  .role { margin: 0; color: var(--green-2); font-weight: 600; font-size: 15px; }
  .detail { margin: 2px 0 0; color: var(--muted); font-size: 14px; }
</style>
```

- [ ] **Step 2: `src/components/Contacts.astro`**

```astro
---
import SectionTitle from './SectionTitle.astro';
import contacts from '../data/contacts.json';
import { t, type Lang } from '../i18n';
interface Props { lang: Lang }
const { lang } = Astro.props;
const d = t(lang);
const c = contacts as Record<'email' | 'phone' | 'telegram' | 'instagram' | 'journal', string | null>;
const items = [
  c.email && { label: d.contacts.email, text: c.email, href: `mailto:${c.email}` },
  c.phone && { label: d.contacts.phone, text: c.phone, href: `https://wa.me/${c.phone.replace(/\D/g, '')}` },
  c.telegram && { label: d.contacts.telegram, text: c.telegram, href: `https://t.me/${c.telegram.replace(/^@/, '')}` },
  c.instagram && { label: d.contacts.instagram, text: c.instagram, href: `https://instagram.com/${c.instagram.replace(/^@/, '')}` },
  c.journal && { label: d.contacts.journal, text: c.journal.replace(/^https?:\/\//, ''), href: c.journal },
].filter(Boolean) as { label: string; text: string; href: string }[];
---
<section id="contacts" class="section">
  <div class="container">
    <SectionTitle n={4} title={d.sections.contacts} lang={lang} />
    {items.length > 0 ? (
      <ul class="list">
        {items.map((i) => (
          <li class="card reveal">
            <p class="label">{i.label}</p>
            <a href={i.href} target={i.href.startsWith('http') ? '_blank' : undefined} rel="noopener">{i.text}</a>
          </li>
        ))}
      </ul>
    ) : (
      <p class="soon card reveal">{d.contacts.soon}</p>
    )}
  </div>
</section>

<style>
  .list { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
  .label { margin: 0 0 4px; color: var(--muted); font-size: 14px; }
  .list a { font-weight: 700; word-break: break-word; }
  .soon { margin: 0; }
</style>
```

- [ ] **Step 3: Подключить**

В `src/pages/[lang]/index.astro` импортировать `Team`, `Contacts` и добавить после `<Rules lang={lang} />`:
```astro
  <Ornament />
  <Team lang={lang} />
  <Ornament />
  <Contacts lang={lang} />
```

- [ ] **Step 4: Проверка**

Run: `npm run build` → `Complete!`.
В превью: две группы по 4 шестиугольника с инициалами в золотой рамке, роли и места работы оргкомитета; блок контактов показывает «Контакты оргкомитета скоро появятся здесь». Временно вписать `"email": "test@example.org"` в `contacts.json` → появляется карточка e-mail с `mailto:`; вернуть `null`.

- [ ] **Step 5: Commit**

```bash
git add src/components/Team.astro src/components/Contacts.astro src/pages/[lang]/index.astro
git commit -m "feat: team hexagon cards and contacts section

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Страница регистрации и отправка формы

**Files:**
- Create: `src/components/RegisterForm.astro`, `src/scripts/register-form.ts`
- Modify: `src/pages/[lang]/register.astro`

**Interfaces:**
- Consumes: `validateRegistration`, `normalizeEmail`, `normalizePhone`, `GRADES`, `RegistrationData` (Task 3); `registrationStatus` (Task 2); `regions.json`, `schedule.json`; `t`.
- Produces: `<RegisterForm lang={Lang} />`. Контракт запроса к Apps Script: `POST` `Content-Type: text/plain;charset=utf-8`, тело — JSON `RegistrationData` с нормализованными `email`, `phone`; ответ `{ ok: true } | { ok: false, error: 'duplicate' | 'closed' | 'invalid' }`.
- DOM: `[data-register]` с `data-lang`, `data-msgs`; панели `[data-panel="form|before|closed|success"]`; `[data-error-for=<field>]`; `[data-form-error]`; `[data-success-email]`.

- [ ] **Step 1: `src/scripts/register-form.ts`**

```ts
import schedule from '../data/schedule.json';
import regions from '../data/regions.json';
import { registrationStatus } from '../lib/schedule';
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
  const status = force ? 'open' : registrationStatus(schedule.registration, new Date());
  show(status === 'open' ? 'form' : status);

  const read = (): RegistrationData => {
    const fd = new FormData(form);
    const s = (k: string) => String(fd.get(k) ?? '').trim();
    return {
      lastName: s('lastName'), firstName: s('firstName'), patronymic: s('patronymic'),
      grade: s('grade'), region: s('region'), district: s('district'), school: s('school'),
      email: s('email'), phone: s('phone'), mentor: s('mentor'),
      consent: fd.get('consent') === 'on', website: s('website'), lang: root.dataset.lang ?? 'ru',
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

    const payload = { ...data, email: normalizeEmail(data.email), phone: normalizePhone(data.phone) };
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
```

- [ ] **Step 2: `src/components/RegisterForm.astro`**

```astro
---
import Tunduk from './Tunduk.astro';
import regions from '../data/regions.json';
import { GRADES } from '../lib/validate';
import { t, type Lang } from '../i18n';
interface Props { lang: Lang }
const { lang } = Astro.props;
const d = t(lang);
const f = d.form;
const msgs = { ...f.errors, sending: f.sending };
---
<div class="register" data-register data-lang={lang} data-msgs={JSON.stringify(msgs)}>
  <div class="head reveal">
    <span class="icon"><Tunduk size={56} /></span>
    <div>
      <h1>{f.title}</h1>
      <p>{f.intro}</p>
    </div>
  </div>

  <div class="panel card" data-panel="before" hidden>
    <h2>{f.beforeTitle}</h2>
    <p>{f.beforeText}</p>
    <a class="btn" href={`/${lang}/`}>{f.backHome}</a>
  </div>

  <div class="panel card" data-panel="closed" hidden>
    <h2>{f.closedTitle}</h2>
    <p>{f.closedText}</p>
    <a class="btn" href={`/${lang}/#schedule`}>{f.backHome}</a>
  </div>

  <div class="panel card success" data-panel="success" hidden>
    <h2>{f.successTitle}</h2>
    <p>{f.successBefore} <strong data-success-email></strong> {f.successAfter}</p>
    <a class="btn" href={`/${lang}/`}>{f.backHome}</a>
  </div>

  <form class="panel card" data-panel="form" novalidate hidden>
    <div class="grid">
      <div class="field">
        <label for="lastName">{f.lastName} *</label>
        <input id="lastName" name="lastName" autocomplete="family-name" aria-describedby="lastName-hint" />
        <p class="hint" id="lastName-hint">{f.nameHint}</p>
        <p class="error" data-error-for="lastName" hidden></p>
      </div>
      <div class="field">
        <label for="firstName">{f.firstName} *</label>
        <input id="firstName" name="firstName" autocomplete="given-name" />
        <p class="error" data-error-for="firstName" hidden></p>
      </div>
      <div class="field">
        <label for="patronymic">{f.patronymic}</label>
        <input id="patronymic" name="patronymic" autocomplete="additional-name" />
      </div>
      <div class="field">
        <label for="grade">{f.grade} *</label>
        <select id="grade" name="grade">
          <option value="">{f.select}</option>
          {GRADES.map((g) => <option value={g}>{g}</option>)}
        </select>
        <p class="error" data-error-for="grade" hidden></p>
      </div>
      <div class="field">
        <label for="region">{f.region} *</label>
        <select id="region" name="region">
          <option value="">{f.select}</option>
          {regions.map((r) => <option value={r.id}>{r[lang]}</option>)}
        </select>
        <p class="error" data-error-for="region" hidden></p>
      </div>
      <div class="field">
        <label for="district">{f.district} *</label>
        <input id="district" name="district" autocomplete="address-level2" />
        <p class="error" data-error-for="district" hidden></p>
      </div>
      <div class="field wide">
        <label for="school">{f.school} *</label>
        <input id="school" name="school" aria-describedby="school-hint" />
        <p class="hint" id="school-hint">{f.schoolHint}</p>
        <p class="error" data-error-for="school" hidden></p>
      </div>
      <div class="field">
        <label for="email">{f.email} *</label>
        <input id="email" name="email" type="email" autocomplete="email" inputmode="email" aria-describedby="email-hint" />
        <p class="hint" id="email-hint">{f.emailHint}</p>
        <p class="error" data-error-for="email" hidden></p>
      </div>
      <div class="field">
        <label for="phone">{f.phone} *</label>
        <input id="phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+996 555 123 456" aria-describedby="phone-hint" />
        <p class="hint" id="phone-hint">{f.phoneHint}</p>
        <p class="error" data-error-for="phone" hidden></p>
      </div>
      <div class="field wide">
        <label for="mentor">{f.mentor}</label>
        <input id="mentor" name="mentor" />
      </div>
      <div class="field wide trap" aria-hidden="true">
        <label for="website">Website</label>
        <input id="website" name="website" tabindex="-1" autocomplete="off" />
      </div>
      <div class="field wide">
        <label class="check"><input type="checkbox" name="consent" /> <span>{f.consent}</span></label>
        <p class="error" data-error-for="consent" hidden></p>
      </div>
    </div>
    <p class="form-error" data-form-error role="alert" hidden></p>
    <button class="btn btn-gold" type="submit">{f.submit}</button>
  </form>
</div>

<script>
  import '../scripts/register-form';
</script>

<style>
  .register { max-width: 820px; margin: 0 auto; }
  .head { display: flex; gap: 18px; align-items: center; margin-bottom: 28px; }
  .head p { margin: 0; color: var(--muted); }
  .icon { color: var(--gold); flex: none; }
  .panel[hidden] { display: none; }
  .success { border: 2px solid var(--gold); }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px 20px; margin-bottom: 20px; }
  .field { display: flex; flex-direction: column; gap: 6px; }
  .wide { grid-column: 1 / -1; }
  label { font-weight: 600; }
  input, select {
    font: inherit; padding: 12px 14px; border: 1.5px solid var(--line); border-radius: 10px; background: #fff; color: var(--ink);
  }
  input:focus, select:focus { border-color: var(--green-2); outline: none; box-shadow: 0 0 0 3px rgba(91, 127, 42, 0.2); }
  [aria-invalid='true'] { border-color: #B3261E; }
  .hint { margin: 0; font-size: 13px; color: var(--muted); }
  .error, .form-error { margin: 0; font-size: 14px; color: #B3261E; font-weight: 600; }
  .form-error { margin-bottom: 14px; }
  .check { display: flex; gap: 10px; align-items: flex-start; font-weight: 500; }
  .check input { width: 20px; height: 20px; margin-top: 2px; flex: none; accent-color: var(--green); }
  .trap { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; }

  @media (max-width: 640px) {
    .grid { grid-template-columns: 1fr; }
    .head { align-items: flex-start; }
  }
</style>
```

- [ ] **Step 3: `src/pages/[lang]/register.astro`**

```astro
---
import Layout from '../../layouts/Layout.astro';
import RegisterForm from '../../components/RegisterForm.astro';
import { langs, t, type Lang } from '../../i18n';

export function getStaticPaths() {
  return langs.map((lang) => ({ params: { lang } }));
}
const lang = Astro.params.lang as Lang;
const d = t(lang);
---
<Layout lang={lang} path="register" title={d.form.title}>
  <section class="section">
    <div class="container"><RegisterForm lang={lang} /></div>
  </section>
</Layout>
```

- [ ] **Step 4: Проверка без принудительного открытия**

Run: `npm run build` → `Complete!`. В превью `/ru/register`: видна панель «Регистрация скоро откроется» (сегодня до 15.12.2026), формы нет.

- [ ] **Step 5: Проверка формы с принудительным открытием и без эндпоинта**

Создать `.env` с `PUBLIC_REG_FORCE_OPEN=true` (без `PUBLIC_FORM_ENDPOINT`), перезапустить dev-сервер (`preview_stop` + `preview_start`).
- Пустая отправка → ошибки под ФИО, классом, областью, районом, школой, e-mail, телефоном, согласием; фокус на «Фамилия».
- Ввести `x@y` в e-mail и `123` в телефон → «Проверьте адрес e-mail», «Номер в формате +996 и 9 цифр».
- Заполнить всё корректно → после отправки красное сообщение «Не удалось отправить заявку…», введённые данные на месте, кнопка снова активна.
- На `/kg/register` — те же сообщения по-кыргызски, регионы по-кыргызски.
- 375px: поля в одну колонку, без горизонтального скролла.

- [ ] **Step 6: Commit** (`.env` в `.gitignore`, не коммитится)

```bash
git add src/components/RegisterForm.astro src/scripts/register-form.ts src/pages/[lang]/register.astro
git commit -m "feat: participant registration page with validation and submit flow

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 12: Google Apps Script и README

**Files:**
- Create: `apps-script/Code.gs`, `apps-script/README.md`, `README.md`

**Interfaces:**
- Consumes: контракт запроса из Task 11; id регионов из `regions.json`.
- Produces: веб-приложение `doPost(e)` → `{ ok: true } | { ok: false, error: 'duplicate' | 'closed' | 'invalid' }`; лист «Участники».

- [ ] **Step 1: `apps-script/Code.gs`**

```js
const SHEET_NAME = 'Участники';
const OPEN = new Date('2026-12-15T00:00:00+06:00');
const CLOSE = new Date('2027-01-10T23:59:59+06:00');
const GRADES = ['7', '8', '9', '10', '11'];
const REGIONS = {
  'bishkek': 'г. Бишкек', 'osh-city': 'г. Ош', 'batken': 'Баткенская область',
  'jalal-abad': 'Джалал-Абадская область', 'issyk-kul': 'Иссык-Кульская область',
  'naryn': 'Нарынская область', 'osh': 'Ошская область', 'talas': 'Таласская область', 'chui': 'Чуйская область',
};
const HEADERS = ['Время', 'Фамилия', 'Имя', 'Отчество', 'Класс', 'Область', 'Город/район', 'Школа', 'E-mail', 'Телефон', 'Наставник', 'Язык'];
const EMAIL_COL = 9;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function doPost(e) {
  let d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (err) {
    return json({ ok: false, error: 'invalid' });
  }

  if (str(d.website)) return json({ ok: true });

  const ignoreWindow = PropertiesService.getScriptProperties().getProperty('IGNORE_WINDOW') === 'true';
  const now = new Date();
  if (!ignoreWindow && (now < OPEN || now > CLOSE)) return json({ ok: false, error: 'closed' });

  const email = str(d.email).toLowerCase();
  const phone = normPhone(str(d.phone));
  const valid =
    str(d.lastName) && str(d.firstName) && GRADES.indexOf(str(d.grade)) !== -1 &&
    REGIONS[str(d.region)] && str(d.district) && str(d.school) &&
    EMAIL_RE.test(email) && phone && d.consent === true;
  if (!valid) return json({ ok: false, error: 'invalid' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet();
    const last = sheet.getLastRow();
    if (last > 1) {
      const emails = sheet.getRange(2, EMAIL_COL, last - 1, 1).getValues();
      for (let i = 0; i < emails.length; i++) {
        if (String(emails[i][0]).trim().toLowerCase() === email) return json({ ok: false, error: 'duplicate' });
      }
    }
    sheet.appendRow([
      now, str(d.lastName), str(d.firstName), str(d.patronymic), str(d.grade), REGIONS[str(d.region)],
      str(d.district), str(d.school), email, phone, str(d.mentor), str(d.lang) === 'kg' ? 'KG' : 'RU',
    ].map(safe));
  } finally {
    lock.releaseLock();
  }
  return json({ ok: true });
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function str(v) {
  return v === undefined || v === null ? '' : String(v).trim().slice(0, 300);
}

function normPhone(v) {
  const m = /^(?:\+?996|0)?(\d{9})$/.exec(v.replace(/[\s()-]/g, ''));
  return m ? '+996' + m[1] : '';
}

// Защита от формул в ячейках (=, +, -, @ в начале строки).
function safe(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
```

- [ ] **Step 2: `apps-script/README.md`**

```markdown
# Приём заявок в Google Таблицу

1. Создайте Google Таблицу, например «Олимпиада по биологии — заявки».
2. В таблице: **Расширения → Apps Script**. Удалите содержимое `Code.gs` и вставьте код из `apps-script/Code.gs` этого репозитория. Сохраните.
3. **Развернуть → Новое развертывание → Тип: Веб-приложение.**
   - Выполнять от имени: **Я**
   - Доступ: **Все**
   Нажмите «Развернуть», разрешите доступ, скопируйте URL вида `https://script.google.com/macros/s/.../exec`.
4. Вставьте URL в переменную окружения сайта `PUBLIC_FORM_ENDPOINT` (локально — файл `.env`, на хостинге — настройки Environment Variables) и пересоберите сайт.
5. Лист «Участники» с заголовками создастся при первой заявке.

## Тест до 15 декабря

- В Apps Script: **Настройки проекта → Свойства скрипта → добавить** `IGNORE_WINDOW` = `true`.
- На сайте локально: `PUBLIC_REG_FORCE_OPEN=true` в `.env`.
- Отправьте тестовую заявку, проверьте строку в таблице, затем повторите с тем же e-mail — должно прийти «Этот e-mail уже зарегистрирован».
- **После теста:** удалите свойство `IGNORE_WINDOW`, удалите тестовые строки, уберите `PUBLIC_REG_FORCE_OPEN`.

## После изменения кода

**Развернуть → Управление развертываниями → ✏️ → Версия: новая → Развернуть.** URL не меняется.
```

- [ ] **Step 3: Корневой `README.md`**

```markdown
# Сайт Всекыргызстанской онлайн-олимпиады по биологии

Astro, статический сайт, RU/KG.

## Команды

- `npm install` — установить зависимости
- `npm run dev` — локальный сервер http://localhost:4321
- `npm test` — юнит-тесты
- `npm run build` — сборка в `dist/`

## Где менять контент

- Даты и окно регистрации — `src/data/schedule.json` (время Бишкека, `+06:00`). Тексты событий — `src/i18n/ru.json` и `kg.json`, раздел `schedule`.
- Команда — `src/data/team.json` (фото: положить файл в `public/team/` и указать `"photo": "/team/имя.jpg"`); подписи ролей — `team.roles` в `src/i18n/*.json`.
- Контакты — `src/data/contacts.json` (`null` = не показывать).
- Правила, положение, FAQ — `src/i18n/ru.json`, `kg.json`.
- PDF положения — положить файл `public/polozhenie.pdf`, кнопка «Скачать PDF» появится сама.

## Заявки

См. `apps-script/README.md`. Переменные окружения — `.env.example`.

## Публикация

Vercel или Netlify: импортировать репозиторий, команда сборки `npm run build`, папка `dist`, переменная `PUBLIC_FORM_ENDPOINT`.
```

- [ ] **Step 4: Синтаксическая проверка Code.gs**

Run: `cp apps-script/Code.gs /tmp/code-check.js && node --check /tmp/code-check.js`
Expected: без вывода (синтаксис корректен).

- [ ] **Step 5: Commit**

```bash
git add apps-script README.md
git commit -m "feat: Apps Script endpoint for registrations and setup docs

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 13: Итоговая проверка

**Files:** без изменений кода (исправления — по найденным проблемам).

- [ ] **Step 1: Тесты и сборка**

Run: `npm test && npm run build`
Expected: все тесты PASS, `Complete!`, без предупреждений.

- [ ] **Step 2: Просмотр обеих версий**

Убрать `.env` (или `PUBLIC_REG_FORCE_OPEN`), перезапустить превью. Проверить `/` → `/ru/`; `/ru/` и `/kg/` целиком: шапка, hero с отсчётом, график (текущее событие золотое), правила, FAQ, команда, контакты «скоро», подвал. Меню-якоря прокручивают к разделам, шапка не перекрывает заголовки.

- [ ] **Step 3: Мобильная ширина и reduced motion**

`resize_window` preset mobile: нет горизонтального скролла на `/ru/`, `/kg/`, `/ru/register` (`document.documentElement.scrollWidth <= innerWidth`), бургер работает. Эмуляция `prefers-reduced-motion` через JS-проверку невозможна в превью — проверить вручную по коду: `reveal.ts`, `lens.ts`, `schedule-section.ts` читают `prefers-reduced-motion`, `global.css` отключает transitions.

- [ ] **Step 4: Консоль**

`read_console_messages` с `onlyErrors: true` на `/ru/`, `/kg/`, `/ru/register` → пусто.

- [ ] **Step 5: Скриншот для владельца**

Сделать скриншоты hero (`/ru/`) и графика, показать пользователю вместе со списком того, что нужно от владельца: контакты, фото команды, PDF положения, проверка кыргызского перевода, написание имени «Бектаяр Амиркан», развёртывание Apps Script.

---

## Изменения после добавления админки (применяются при реализации)

- `schedule.json` без отдельного объекта `registration`: окно регистрации берётся из события `registration` функцией `registrationWindow(events): { open: string; close: string }` в `src/lib/schedule.ts`. Все места, где использовалось `schedule.registration`, используют `registrationWindow(schedule.events)`.
- Тест `schedule.json` сравнивает даты через `Date.parse`, а не строки (CMS сохраняет ISO в UTC).
- Apps Script читает `OPEN`/`CLOSE` из свойств скрипта (с дефолтами из документа).

### Task 14: Админ-панель `/admin` (Sveltia CMS)

**Files:**
- Create: `public/admin/index.html`, `public/admin/config.yml`
- Modify: `README.md` (раздел «Админка»)

- [ ] **Step 1:** `public/admin/index.html` подключает `https://unpkg.com/@sveltia/cms@0.262.1/dist/sveltia-cms.js`, `<meta name="robots" content="noindex">`.
- [ ] **Step 2:** `public/admin/config.yml`: backend `github` (`repo: OWNER/bio-olympiad-kg`, `branch: main`), `media_folder: public/team`, `public_folder: /team`; коллекция «Данные» (files: `src/data/schedule.json`, `team.json`, `contacts.json`) и «Тексты» (files: `src/i18n/ru.json`, `src/i18n/kg.json` с общей схемой полей через YAML-якорь). Поля повторяют структуру JSON 1:1, id событий и ключи ролей — `select`/скрытые, чтобы не ломать связи.
- [ ] **Step 3:** Проверка: `npm run build` копирует `dist/admin/`; `/admin/` открывается в превью и показывает экран входа без ошибок в консоли.
- [ ] **Step 4:** README: как создать репозиторий, вписать `repo`, создать fine-grained токен (Contents: Read and write), войти в `/admin`, как работает публикация.
- [ ] **Step 5:** Commit.

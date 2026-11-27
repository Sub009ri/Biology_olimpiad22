import { describe, expect, it } from 'vitest';
import ru from '../src/i18n/ru.json';
import kg from '../src/i18n/kg.json';
import en from '../src/i18n/en.json';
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
  it('kg and en have exactly the same structure as ru', () => {
    expect(shape(kg)).toEqual(shape(ru));
    expect(shape(en)).toEqual(shape(ru));
  });
  it('every schedule event has texts', () => {
    for (const e of schedule.events) {
      expect(ru.schedule).toHaveProperty(e.id);
      expect(kg.schedule).toHaveProperty(e.id);
    }
  });
  it('every schedule group has a title', () => {
    for (const e of schedule.events) {
      expect(ru.scheduleGroups).toHaveProperty(e.group);
      expect(kg.scheduleGroups).toHaveProperty(e.group);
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
      expect(r.en.length).toBeGreaterThan(0);
    }
  });
});

describe('photos', () => {
  it('every photo used on the site exists and has credits', async () => {
    const { existsSync } = await import('node:fs');
    const photos = (await import('../src/data/photos.json')).default as { files: string[]; author: string; license: string; page: string }[];
    const used = photos.flatMap((p) => p.files);
    for (const f of ['tunduk', 'elodea', 'elodea-sq', 'diatoms', 'mitosis', 'onion', 'shyrdak']) {
      expect(used).toContain(f);
      expect(existsSync(`public/photos/${f}.webp`)).toBe(true);
    }
    for (const p of photos) {
      expect(p.author.length).toBeGreaterThan(0);
      expect(p.license.length).toBeGreaterThan(0);
      expect(p.page).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
    }
  });
  it('gallery has a caption for each of the 4 micrographs in every language', () => {
    expect(ru.gallery.items).toHaveLength(4);
    expect(kg.gallery.items).toHaveLength(4);
    expect(en.gallery.items).toHaveLength(4);
  });
});

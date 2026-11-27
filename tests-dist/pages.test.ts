import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const BASE = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
const LANGS = ['ru', 'kg', 'en'] as const;
const HTML_LANG = { ru: 'ru', kg: 'ky', en: 'en' } as const;
const PAGES = ['', 'register'] as const;

function page(lang: string, path: string): string {
  const file = `dist/${lang}/${path ? `${path}/` : ''}index.html`;
  expect(existsSync(file), `${file} must exist — run npm run build first`).toBe(true);
  return readFileSync(file, 'utf-8');
}

function attrs(raw: string): Record<string, string> {
  return Object.fromEntries([...raw.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
}

/** All language links of the header switcher, in document order. */
function switcherLinks(html: string) {
  const start = html.indexOf('data-lang-switch');
  expect(start, 'language switcher must be in the page').toBeGreaterThan(-1);
  const block = html.slice(start, html.indexOf('</div>', start));
  return [...block.matchAll(/<a\b([^>]*)>([^<]*)<\/a>/g)].map((m) => ({ ...attrs(m[1]), text: m[2].trim() }));
}

describe.each(LANGS)('/%s/ pages', (lang) => {
  describe.each(PAGES)('path "%s"', (path) => {
    const html = page(lang, path);

    it('has the right <html lang>', () => {
      expect(html).toMatch(new RegExp(`<html[^>]*lang="${HTML_LANG[lang]}"`));
    });

    it('shows all three languages in one switcher, in the order RU KG EN', () => {
      const links = switcherLinks(html);
      expect(links.map((l) => l.text)).toEqual(['RU', 'KG', 'EN']);
      expect(links.map((l) => l.href)).toEqual(LANGS.map((l) => `${BASE}/${l}/${path}`));
    });

    it('marks exactly the current language as active', () => {
      const links = switcherLinks(html);
      const active = links.filter((l) => /\bactive\b/.test(l.class ?? ''));
      expect(active.map((l) => l.text)).toEqual([lang.toUpperCase()]);
      expect(active[0]['aria-current']).toBe('true');
      expect(links.filter((l) => l['aria-current']).length).toBe(1);
    });

    it('puts the sliding pill under the current language', () => {
      const m = html.match(/data-lang-switch[^>]*style="--i: (\d)"/) ?? html.match(/style="--i: (\d)"[^>]*data-lang-switch/);
      expect(m?.[1]).toBe(String(LANGS.indexOf(lang)));
      expect(html).toContain('class="lang-pill');
    });

    it('carries the build id that matches /version.json', () => {
      const build = html.match(/<meta name="build-id" content="([^"]+)"/)?.[1];
      const version = JSON.parse(readFileSync('dist/version.json', 'utf-8')) as { build: string };
      expect(build).toBeTruthy();
      expect(build).toBe(version.build);
    });
  });
});

describe('emblem line-drawing CSS', () => {
  it('uses dash values longer than any emblem path (no reliance on pathLength scaling)', () => {
    const css = readdirSync('dist/_astro').filter((f) => f.endsWith('.css')).map((f) => readFileSync(`dist/_astro/${f}`, 'utf-8')).join('\n');
    expect(css).toMatch(/stroke-dasharray:\s*2000/);
    expect(css).not.toMatch(/stroke-dasharray:\s*1[;}]/);
  });
});

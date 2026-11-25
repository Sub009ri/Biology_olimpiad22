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

import ru from './ru.json';
import kg from './kg.json';
import en from './en.json';

export const langs = ['ru', 'kg', 'en'] as const;
export type Lang = (typeof langs)[number];
export type Dict = typeof ru;

const dicts: Record<Lang, Dict> = { ru, kg, en };

export function t(lang: Lang): Dict {
  return dicts[lang];
}

export function htmlLang(lang: Lang): 'ru' | 'ky' | 'en' {
  return lang === 'kg' ? 'ky' : lang;
}

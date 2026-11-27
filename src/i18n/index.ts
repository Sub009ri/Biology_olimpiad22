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

/** Languages to offer in the switcher (all except the current one). */
export function otherLangs(lang: Lang): Lang[] {
  return langs.filter((l) => l !== lang);
}

export function htmlLang(lang: Lang): 'ru' | 'ky' | 'en' {
  return lang === 'kg' ? 'ky' : lang;
}

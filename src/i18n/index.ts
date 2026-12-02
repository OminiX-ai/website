import en, { type Strings } from './en';
import zh from './zh';

export type Locale = 'en' | 'zh';
export const locales: Record<Locale, Strings> = { en, zh };
export const t = (locale: Locale): Strings => locales[locale];

/** The other locale's home path, for the EN | 中文 switch. */
export const homeOf = (locale: Locale) => locales[locale].home;

/**
 * Split a headline into phrases that must not break internally.
 * Chinese can wrap between any two characters, so each phrase becomes an inline-block
 * (DESIGN.md §7.5). "|" marks an explicit break; full-width punctuation is a break too.
 */
export function phrases(text: string): string[] {
  return text
    .split('|')
    .flatMap((part) => part.split(/(?<=[，。！？、；：])/))
    .map((p) => p)
    .filter((p) => p.length > 0);
}

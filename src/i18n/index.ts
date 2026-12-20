import { en, type I18nKey } from './en';
import { ar } from './ar';
import type { Language } from '../types/models';

export type { I18nKey };

export function getTranslator(lang: Language) {
  const dict = lang === 'ar' ? ar : en;
  return (key: I18nKey): string => dict[key] ?? en[key];
}

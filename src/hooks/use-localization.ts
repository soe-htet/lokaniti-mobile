import { useTranslation } from 'react-i18next';
import type { Chapter, Verse } from '@/types/lokaniti';
import type { Language } from '@/types/settings';
import { chapterLabel, verseText } from '@/utils/wisdom';
import { formatNumber } from '@/utils/format-number';
export function useLocalization() {
  const { t, i18n } = useTranslation();
  const language: Language = i18n.resolvedLanguage === 'en' ? 'en' : 'my';
  const number = (value: number | string) => formatNumber(value, language);
  return {
    t, language, number,
    chapterTitle: (chapter: Chapter) => chapterLabel(chapter, language),
    sectionTitle: (verse: Verse) => t('reader.section', { number: number(verse.number) }),
    content: (verse: Verse) => verseText(verse, language),
  };
}

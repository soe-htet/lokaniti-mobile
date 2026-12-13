import type { Chapter, Verse } from "@/types/lokaniti";

import type { Language } from '@/types/settings';
import { formatNumber } from '@/utils/format-number';
import my from '@/locales/my.json';
import en from '@/locales/en.json';

export const myanmarNumber = (number: number) => formatNumber(number, 'my');

export const chapterLabel = (chapter: Chapter, language: Language = 'my') => {
  const preferred = language === 'my' ? chapter.titleMyanmar : chapter.titleEnglish;
  const fallback = language === 'my' ? chapter.titleEnglish : chapter.titleMyanmar;
  const title = preferred?.trim() ? preferred : fallback;
  return title?.trim() && !/^အခန်း\s*\([၀-၉0-9]+\)$/.test(title.trim())
    ? title
    : (language === 'my' ? my : en).chapters.fallback.replace('{{number}}', formatNumber(chapter.id, language));
};
export const verseLabel = (verse: Verse, language: Language = 'my') =>
  (language === 'my' ? my : en).reader.section.replace('{{number}}', formatNumber(verse.number, language));
export const verseText = (verse: Verse, language: Language = 'my') => {
  const preferred = language === 'my' ? verse.myanmar : verse.english;
  const fallback = language === 'my' ? verse.english : verse.myanmar;
  return preferred?.trim() ? preferred : fallback || '';
};

// Encode local calendar components as a UTC ordinal, avoiding DST-length days.
export function localDayNumber(date: Date): number {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  );
}

export function dailyVerse(
  verses: readonly Verse[],
  date = new Date(),
): Verse | undefined {
  if (!verses.length) return undefined;
  return verses[
    ((localDayNumber(date) % verses.length) + verses.length) % verses.length
  ];
}

export function randomVerse(verses: readonly Verse[]): Verse | undefined {
  return verses[Math.floor(Math.random() * verses.length)];
}

export function shareMessage(verse: Verse, chapter: Chapter, language: Language = 'my', bilingual = false): string {
  const labels = language === 'my' ? my : en;
  // The detail reader deliberately keeps both original languages and explanations.
  const text = bilingual ? [verse.myanmar, verse.english,
    (verse.myanmarExplanation || verse.englishExplanation) ? labels.reader.explanation : null,
    verse.myanmarExplanation, verse.englishExplanation].filter(Boolean).join('\n\n') : verseText(verse, language);
  return `${text}\n\n${chapterLabel(chapter, language)} · ${verseLabel(verse, language)}\n${labels.common.appName}`;
}

// Array order is authoritative; IDs and verse numbers need not be sequential.
export function sectionNavigation(chapter: Chapter, verseId: string) {
  const index = chapter.verses.findIndex((verse) => verse.id === verseId);
  if (index < 0) return undefined;
  return {
    position: index + 1,
    total: chapter.verses.length,
    previous: chapter.verses[index - 1],
    next: chapter.verses[index + 1],
  };
}

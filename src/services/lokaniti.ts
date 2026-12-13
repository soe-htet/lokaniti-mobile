import source from '@/data/lokaniti.json';
import type { Chapter, LokanitiContent, Verse } from '@/types/lokaniti';

// Static import bundles the original content; no network or database is needed.
const content: LokanitiContent = source;
const verses: readonly Verse[] = content.chapters.flatMap((chapter) => chapter.verses);

const readableVerses = verses.filter((verse) => verse.myanmar?.trim() || verse.english?.trim());

export const lokanitiService = {
  getReadableVerses: (): readonly Verse[] => readableVerses,
  getChapterForVerse: (id: string): Chapter | undefined =>
    content.chapters.find((chapter) => chapter.verses.some((verse) => verse.id === id)),
  getContent: (): LokanitiContent => content,
  getChapters: (): readonly Chapter[] => content.chapters,
  getChapter: (id: number): Chapter | undefined => content.chapters.find((chapter) => chapter.id === id),
  getVerses: (): readonly Verse[] => verses,
  getVersesByChapter: (id: number): readonly Verse[] =>
    content.chapters.find((chapter) => chapter.id === id)?.verses ?? [],
  getVerse: (id: string): Verse | undefined => verses.find((verse) => verse.id === id),
};

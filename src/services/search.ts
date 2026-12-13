import { lokanitiService } from '@/services/lokaniti';
import type { Chapter, Verse } from '@/types/lokaniti';

// Normalize only the search index, never the source or rendered text. Keep an
// offset map so NFC/case/whitespace changes do not corrupt highlighted Burmese.
function indexedText(source: string) {
  let normalized = '';
  const starts: number[] = [];
  const ends: number[] = [];
  for (const match of source.matchAll(/\s+|[^\s\p{M}]\p{M}*|\p{M}+/gu)) {
    const text = /^\s+$/u.test(match[0]) ? ' ' : match[0].normalize('NFC').toLowerCase();
    normalized += text;
    for (let i = 0; i < text.length; i++) {
      starts.push(match.index);
      ends.push(match.index + match[0].length);
    }
  }
  return { source, normalized, starts, ends };
}
export const normalizeSearchQuery = (query: string) => indexedText(query).normalized.trim();

type Field = ReturnType<typeof indexedText> & { kind: 'verse' | 'explanation' | 'title' };
export type SearchResult = {
  verse: Verse;
  chapter: Chapter;
  kind: Field['kind'];
  source: string;
  matchStart: number;
  matchEnd: number;
};

export function createSearchIndex(chapters: readonly Chapter[]) {
  const records = chapters.flatMap((chapter) => chapter.verses.map((verse) => {
    const fields: Field[] = [];
    const add = (kind: Field['kind'], ...values: (string | null | undefined)[]) => {
      for (const value of values) if (value?.trim()) fields.push({ ...indexedText(value), kind });
    };
    // These are all text fields in the actual schema. Pali embedded in any
    // original field is searchable without transliteration or invented content.
    add('verse', verse.myanmar, verse.english);
    add('explanation', verse.myanmarExplanation, verse.englishExplanation);
    add('title', chapter.titleMyanmar, chapter.titleEnglish);
    return { chapter, verse, fields };
  }));
  return (query: string): SearchResult[] => {
    const normalized = normalizeSearchQuery(query);
    if (!normalized) return [];
    const matches: (SearchResult & { rank: number; order: number })[] = [];
    records.forEach(({ chapter, verse, fields }, order) => {
      let best: (SearchResult & { rank: number; order: number }) | undefined;
      for (const field of fields) {
        const index = field.normalized.indexOf(normalized);
        if (index < 0) continue;
        const rank = ({ verse: 0, explanation: 2, title: 4 }[field.kind]) + (field.normalized.trim() === normalized ? 0 : 1);
        if (!best || rank < best.rank) best = {
          chapter, verse, kind: field.kind, source: field.source,
          matchStart: field.starts[index], matchEnd: field.ends[index + normalized.length - 1], rank, order,
        };
      }
      if (best) matches.push(best);
    });
    return matches.sort((a, b) => a.rank - b.rank || a.order - b.order);
  };
}

// Built once from bundled local content; each query returns at most one result per verse.
export const searchVerses = createSearchIndex(lokanitiService.getChapters());

export function matchPreview(result: Pick<SearchResult, 'source' | 'matchStart' | 'matchEnd'>) {
  const { source, matchStart, matchEnd } = result;
  // Break at a Unicode letter/number boundary, avoiding a preview that begins
  // halfway through a Myanmar combining sequence or a UTF-16 surrogate pair.
  let start = Math.max(0, matchStart - 45);
  while (start > 0 && start < matchStart && !/[\p{L}\p{N}\s]/u.test(source[start])) start++;
  let end = Math.min(source.length, matchEnd + 100);
  while (end < source.length && /[\p{M}\uDC00-\uDFFF]/u.test(source[end])) end++;
  return {
    before: `${start > 0 ? '…' : ''}${source.slice(start, matchStart)}`,
    match: source.slice(matchStart, matchEnd),
    after: `${source.slice(matchEnd, end)}${end < source.length ? '…' : ''}`,
  };
}

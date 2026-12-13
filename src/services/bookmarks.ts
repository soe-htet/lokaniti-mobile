import { lokanitiService } from '@/services/lokaniti';
export type BookmarkTimes = Readonly<Record<string, number | null>>;
export type BookmarkSort = 'recent' | 'book';

export function bookmarkedVerses(ids: readonly string[], times: BookmarkTimes, sort: BookmarkSort) {
  const saved = new Set(ids);
  const result = lokanitiService.getVerses().filter((verse) => saved.has(verse.id));
  if (sort === 'recent') {
    // Unknown legacy dates stay unknown and follow known dates in book order.
    // Stable sorting also gives equal timestamps a deterministic book-order tie.
    result.sort((a, b) => (times[b.id] ?? -Infinity) - (times[a.id] ?? -Infinity) || 0);
  }
  return result;
}

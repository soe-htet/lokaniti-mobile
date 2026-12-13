import { lokanitiService } from '@/services/lokaniti';
import type { BookmarkTimes } from '@/services/bookmarks';
import { storage } from '@/services/storage';

type Persistence = Pick<typeof storage, 'getItem' | 'setItem'>;
type ReadingState = {
  readonly bookmarks: readonly string[];
  readonly bookmarkTimes: BookmarkTimes;
  readonly lastReadId: string | null;
  readonly ready: boolean;
  readonly error: string | null;
};

// One shared store, with serialized writes: rapid taps and hydration cannot
// overwrite a newer change. Bookmark changes are optimistic with rollback on failure.
export function createReadingStore(persistence: Persistence, now = Date.now) {
  let state: ReadingState = { bookmarks: [], bookmarkTimes: {}, lastReadId: null, ready: false, error: null };
  let loading: Promise<void> | undefined;
  let queue = Promise.resolve();
  const listeners = new Set<() => void>();
  const validId = (id: unknown): id is string => typeof id === 'string' && !!lokanitiService.getVerse(id);
  const publish = (next: ReadingState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  const initialize = (): Promise<void> => {
    if (state.ready) return Promise.resolve();
    if (loading) return loading;
    loading = (async () => {
      try {
        const [savedBookmarks, lastReadId] = await Promise.all([
          persistence.getItem('bookmarks'), persistence.getItem('last-read'),
        ]);
        let parsed: unknown = [];
        try { parsed = savedBookmarks ? JSON.parse(savedBookmarks) : []; } catch { /* Ignore malformed saved IDs. */ }
        // Accept legacy ID arrays and the timestamp-aware format. Never invent
        // dates for old bookmarks; migration is persisted with the next edit.
        const entries = Array.isArray(parsed) ? parsed :
          parsed && typeof parsed === 'object' && 'version' in parsed && parsed.version === 2 && 'items' in parsed && Array.isArray(parsed.items) ? parsed.items : [];
        const bookmarks: string[] = [];
        const bookmarkTimes: Record<string, number | null> = {};
        for (const entry of entries) {
          const id: unknown = typeof entry === 'string' ? entry : entry?.id;
          if (!validId(id) || bookmarks.includes(id)) continue;
          const date: unknown = typeof entry === 'object' && entry ? entry.addedAt : null;
          bookmarks.push(id);
          bookmarkTimes[id] = typeof date === 'number' && Number.isFinite(date) && date >= 0 ? date : null;
        }
        publish({ bookmarks, bookmarkTimes, lastReadId: validId(lastReadId) ? lastReadId : null, ready: true, error: null });
      } catch (error) {
        publish({ ...state, error: 'Saved reading data could not be loaded. Please retry.' });
        throw error;
      } finally {
        loading = undefined;
      }
    })();
    return loading;
  };
  const enqueue = (operation: () => Promise<void>) => {
    const task = queue.then(async () => {
      await initialize();
      await operation();
    });
    queue = task.catch(() => undefined);
    return task;
  };

  const changeBookmark = (id: string, removeOnly = false) => enqueue(async () => {
    if (!validId(id)) throw new Error('Unknown verse');
    const saved = state.bookmarks.includes(id);
    if (removeOnly && !saved) return;
    const before = { bookmarks: state.bookmarks, bookmarkTimes: state.bookmarkTimes };
    const bookmarks = saved ? state.bookmarks.filter((savedId) => savedId !== id) : [...state.bookmarks, id];
    const bookmarkTimes = { ...state.bookmarkTimes };
    if (saved) delete bookmarkTimes[id];
    else bookmarkTimes[id] = now();
    publish({ ...state, bookmarks, bookmarkTimes });
    try {
      await persistence.setItem('bookmarks', JSON.stringify({
        version: 2, items: bookmarks.map((savedId) => ({ id: savedId, addedAt: bookmarkTimes[savedId] ?? null })),
      }));
    } catch (error) {
      publish({ ...state, ...before });
      throw error;
    }
  });

  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    initialize,
    toggleBookmark: (id: string) => changeBookmark(id),
    removeBookmark: (id: string) => changeBookmark(id, true),
    setLastRead: (id: string) => enqueue(async () => {
      if (!validId(id)) throw new Error('Unknown verse');
      if (state.lastReadId === id) return;
      await persistence.setItem('last-read', id);
      publish({ ...state, lastReadId: id });
    }),
  };
}

export const readingStore = createReadingStore(storage);

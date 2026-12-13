import { useEffect, useSyncExternalStore } from 'react';
import { readingStore } from '@/services/reading-store';

export function useReadingState() {
  const state = useSyncExternalStore(readingStore.subscribe, readingStore.getSnapshot, readingStore.getSnapshot);
  useEffect(() => { void readingStore.initialize().catch(() => undefined); }, []);
  return state;
}

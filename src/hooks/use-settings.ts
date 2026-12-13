import { useEffect, useSyncExternalStore } from 'react';
import { settingsStore } from '@/services/settings-store';
export function useSettings() {
  const settings = useSyncExternalStore(settingsStore.subscribe, settingsStore.getSnapshot, settingsStore.getSnapshot);
  useEffect(() => { void settingsStore.initialize().catch(() => undefined); }, []);
  return settings;
}

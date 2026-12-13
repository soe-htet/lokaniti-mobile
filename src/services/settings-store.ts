import { storage } from '@/services/storage';
import i18n from '@/services/i18n';
import type { Language, Preferences } from '@/types/settings';

type State = Preferences & { ready: boolean; error: 'load' | 'save' | null };
type Persistence = Pick<typeof storage, 'getItem' | 'setItem'>;
export function createSettingsStore(persistence: Persistence, changeLanguage: (language: Language) => void) {
  let state: State = { reminder: { enabled: false, hour: 8, minute: 0 }, language: 'my', readingSize: 'medium', ready: false, error: null };
  let loading: Promise<void> | undefined;
  let writes = Promise.resolve();
  let revision = 0;
  const listeners = new Set<() => void>();
  const publish = (next: State) => { state = next; listeners.forEach((listener) => listener()); };
  const initialize = (): Promise<void> => {
    if (state.ready) return Promise.resolve();
    if (loading) return loading;
    loading = (async () => {
      try {
        const saved = await persistence.getItem('settings');
        let parsed: Partial<Preferences> = {};
        try { parsed = saved ? JSON.parse(saved) ?? {} : {}; } catch { /* Invalid preferences use defaults. */ }
        const language = parsed.language === 'en' ? 'en' : 'my';
        const readingSize = parsed.readingSize === 'small' || parsed.readingSize === 'large' ? parsed.readingSize : 'medium';
        changeLanguage(language);
        const { enabled, hour, minute } = parsed.reminder ?? {};
        const reminder = {
          enabled: enabled === true,
          hour: typeof hour === 'number' && Number.isInteger(hour) && hour >= 0 && hour < 24 ? hour : 8,
          minute: typeof minute === 'number' && Number.isInteger(minute) && minute >= 0 && minute < 60 ? minute : 0,
        };
        publish({ language, readingSize, reminder, ready: true, error: null });
      } catch (error) {
        publish({ ...state, error: 'load' });
        throw error;
      } finally { loading = undefined; }
    })();
    return loading;
  };
  const save = () => {
    const currentRevision = ++revision;
    const payload = JSON.stringify({ reminder: state.reminder, language: state.language, readingSize: state.readingSize });
    const task = writes.then(() => persistence.setItem('settings', payload));
    writes = task.then(() => {
      if (revision === currentRevision) publish({ ...state, error: null });
    }, () => {
      if (revision === currentRevision) publish({ ...state, error: 'save' });
    });
    return writes;
  };
  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    initialize,
    update: (patch: Partial<Preferences>) => {
      if (!state.ready) return Promise.resolve();
      const next = { ...state, ...patch, error: null };
      if (next.language !== state.language) changeLanguage(next.language);
      publish(next);
      return save();
    },
    save,
  };
}
export const settingsStore = createSettingsStore(storage, (language) => { void i18n.changeLanguage(language); });

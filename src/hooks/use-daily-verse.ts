import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { lokanitiService } from '@/services/lokaniti';
import { dailyVerse } from '@/utils/wisdom';

const select = () => dailyVerse(lokanitiService.getReadableVerses());

export function useDailyVerse() {
  const [verse, setVerse] = useState(select);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      setVerse(select());
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      // Also notice clock/timezone changes while the app stays active.
      timer = setTimeout(refresh, Math.min(midnight.getTime() - now.getTime() + 50, 60_000));
    };
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
      else clearTimeout(timer);
    });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, []);
  return verse;
}

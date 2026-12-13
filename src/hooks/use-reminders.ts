import { useEffect } from 'react';
import { AppState } from 'react-native';
import * as N from 'expo-notifications';
import { router, useNavigationContainerRef, useRootNavigationState } from 'expo-router';
import { nativeReminders, owned, syncReminder } from '@/services/notifications';
import { lokanitiService } from '@/services/lokaniti';
import { dailyVerse } from '@/utils/wisdom';

let handled = '';
export function useReminders(ready: boolean, language: string) {
  const navigation = useNavigationContainerRef();
  const key = useRootNavigationState()?.key;
  useEffect(() => {
    if (!ready || !nativeReminders) return;
    void syncReminder();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void syncReminder();
    });
    return () => sub.remove();
  }, [ready, language]);

  useEffect(() => {
    if (!ready || !key || !nativeReminders) return;
    const open = (response: N.NotificationResponse | null) => {
      try {
        if (!response || response.actionIdentifier !== N.DEFAULT_ACTION_IDENTIFIER ||
            !owned(response.notification.request) || !navigation.isReady()) return;
        const token = response.notification.request.identifier + ':' + response.notification.date;
        if (handled === token) return;
        const verse = dailyVerse(lokanitiService.getReadableVerses());
        if (!verse) return;
        const state = navigation.getRootState();
        const route = state.routes[state.index];
        if (route?.name === 'verse/[id]') router.setParams({ id: verse.id });
        else router.navigate({ pathname: '/verse/[id]', params: { id: verse.id } });
        handled = token;
        N.clearLastNotificationResponse();
      } catch (error) { console.warn(error); }
    };
    let sub: ReturnType<typeof N.addNotificationResponseReceivedListener> | undefined;
    try {
      N.setNotificationHandler({ handleNotification: async () => ({
        shouldShowBanner: true, shouldShowList: true, shouldSetBadge: false, shouldPlaySound: false,
      }) });
      sub = N.addNotificationResponseReceivedListener(open);
      open(N.getLastNotificationResponse());
    } catch (error) { console.warn(error); }
    return () => { sub?.remove(); N.setNotificationHandler(null); };
  }, [ready, key, navigation]);
}

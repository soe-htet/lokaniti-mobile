import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import * as N from 'expo-notifications';
import { Platform } from 'react-native';
import i18n from '@/services/i18n';
import { settingsStore } from '@/services/settings-store';
import type { Reminder } from '@/types/settings';

export const dailyId = 'lokaniti.daily';
export const nativeReminders = Platform.OS === 'ios' || Platform.OS === 'android';
export const owned = (request: N.NotificationRequest) =>
  request.identifier === dailyId || request.content.data?.kind === dailyId;

type Status = 'off' | 'active' | 'blocked' | 'denied' | 'error';
let status: Status = 'off';
const listeners = new Set<() => void>();
export const reminderStatus = {
  snapshot: () => status,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
};

async function permission(prompt: boolean, name: string) {
  if (Platform.OS === 'android' && Number(Platform.Version) >= 26) {
    const channel = await N.setNotificationChannelAsync(dailyId, {
      name, importance: AndroidImportance.DEFAULT, showBadge: false,
    });
    if (channel?.importance === AndroidImportance.NONE) return 'blocked';
  }
  let result = await N.getPermissionsAsync();
  if (prompt && !result.granted && result.canAskAgain) {
    result = await N.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: false, allowSound: false },
    });
  }
  const allowed = result.ios
    ? [IosAuthorizationStatus.AUTHORIZED, IosAuthorizationStatus.PROVISIONAL,
      IosAuthorizationStatus.EPHEMERAL].includes(result.ios.status)
    : result.granted;
  return allowed ? 'active' : result.canAskAgain ? 'denied' : 'blocked';
}

async function reconcile(change?: Partial<Reminder>): Promise<Status> {
  const { reminder, language, ready } = settingsStore.getSnapshot();
  if (!ready || !nativeReminders) return 'off';
  const target = { ...reminder, ...change };
  const t = i18n.getFixedT(language);
  const title = t('notifications.title');
  const body = t('notifications.body');
  const pending = (await N.getAllScheduledNotificationsAsync()).filter(owned);
  const access = target.enabled ? await permission(change?.enabled === true, title) : 'off';
  target.enabled = access === 'active';
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || String(new Date().getTimezoneOffset());
  const { hour, minute } = target;
  const valid = target.enabled && pending.find(({ trigger, content }) => {
    if (!trigger || !('type' in trigger)) return false;
    const time = trigger.type === 'calendar' && trigger.repeats
      ? ('dateComponents' in trigger ? trigger.dateComponents as { hour?: number; minute?: number } : trigger)
      : trigger.type === 'daily' ? trigger : null;
    return time?.hour === hour && time.minute === minute &&
      content.title === title && content.body === body && content.data?.zone === zone;
  });
  for (const request of pending) {
    if (request !== valid) await N.cancelScheduledNotificationAsync(request.identifier);
  }
  if (target.enabled && !valid) {
    try {
      await N.scheduleNotificationAsync({
        identifier: dailyId,
        content: { title, body, data: { kind: dailyId, zone } },
        trigger: { type: N.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: dailyId },
      });
    } catch (error) {
      if (reminder.enabled) await settingsStore.update({ reminder: { ...reminder, enabled: false } });
      throw error;
    }
  }
  if (target.enabled !== reminder.enabled || hour !== reminder.hour || minute !== reminder.minute) {
    await settingsStore.update({ reminder: target });
  }
  if (access === 'off' && !change && (status === 'blocked' || status === 'denied')) {
    return (await N.getPermissionsAsync()).granted ? 'off' : status;
  }
  return access;
}

// Serialize permission prompts, foreground checks and edits against the latest settings.
let queue = Promise.resolve();
let failedChange: Partial<Reminder> | undefined;
export function retryReminder() { return syncReminder(failedChange); }
export function syncReminder(change?: Partial<Reminder>) {
  queue = queue.then(async () => {
    try {
      status = await reconcile(change);
      failedChange = undefined;
    } catch {
      failedChange = change?.enabled === false ? change : change ? { enabled: true, ...change } : undefined;
      status = 'error';
    }
    listeners.forEach((listener) => listener());
  });
  return queue;
}

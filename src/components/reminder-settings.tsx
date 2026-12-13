import { useState, useSyncExternalStore } from 'react';
import { Alert, Linking, Platform, StyleSheet, Switch, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { AppText } from '@/components/app-text';
import { ActionButton } from '@/components/action-button';
import { theme } from '@/constants/theme';
import { useSettings } from '@/hooks/use-settings';
import { useLocalization } from '@/hooks/use-localization';
import { reminderStatus, retryReminder, syncReminder } from '@/services/notifications';
import type { Reminder } from '@/types/settings';

export function ReminderSettings() {
  const { reminder } = useSettings();
  const { t, number } = useLocalization();
  const status = useSyncExternalStore(reminderStatus.subscribe, reminderStatus.snapshot, reminderStatus.snapshot);
  const [picker, setPicker] = useState<Date | null>(null);
  const [busy, setBusy] = useState(false);
  const update = (change: Partial<Reminder>) => {
    setPicker(null);
    setBusy(true);
    void syncReminder(change).finally(() => setBusy(false));
  };
  const confirm = (date: Date) => update({ hour: date.getHours(), minute: date.getMinutes() });
  const time = [reminder.hour, reminder.minute].map(n => number(String(n).padStart(2, '0'))).join(':');
  return <View style={styles.section}>
    <AppText variant="heading" accessibilityRole="header">{t('notifications.heading')}</AppText>
    <View style={styles.row}>
      <AppText style={{ flex: 1 }}>{t('notifications.toggle')}</AppText>
      <Switch accessibilityLabel={t('notifications.toggle')} disabled={busy}
        value={reminder.enabled} trackColor={{ true: theme.colors.accent }}
        onValueChange={enabled => update({ enabled })} />
    </View>
    {reminder.enabled && <>
      <ActionButton icon="time-outline" showLabel disabled={busy}
        label={t('notifications.time') + ' · ' + time}
        onPress={() => setPicker(new Date(2000, 0, 15, reminder.hour, reminder.minute))} />
      {picker && <>
        <DateTimePicker mode="time" value={picker} display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onDismiss={() => setPicker(null)}
          onValueChange={(_, date) => Platform.OS === 'ios' ? setPicker(date) : confirm(date)} />
        {Platform.OS === 'ios' && <View style={styles.row}>
          <ActionButton icon="close" label={t('common.cancel')} showLabel onPress={() => setPicker(null)} />
          <ActionButton icon="checkmark" label={t('notifications.done')} showLabel onPress={() => confirm(picker)} />
        </View>}
      </>}
    </>}
    <AppText accessibilityLiveRegion="polite">{busy ? t('common.loading') : t('notifications.' + status)}</AppText>
    {(status === 'blocked' || status === 'denied') &&
      <ActionButton icon="settings-outline" showLabel label={t('notifications.open')}
        onPress={() => void Linking.openSettings().catch(() => Alert.alert(t('notifications.openError')))} />}
    {status === 'error' && <ActionButton icon="refresh" showLabel label={t('common.retry')}
      onPress={() => void retryReminder()} />}
  </View>;
}
const styles = StyleSheet.create({
  section: { gap: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: theme.spacing.md, backgroundColor: theme.colors.surface, borderRadius: theme.radius.sm },
});

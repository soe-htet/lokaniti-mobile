import { ReminderSettings } from '@/components/reminder-settings';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { ActionButton } from '@/components/action-button';
import { AppText } from '@/components/app-text';
import { ReadingText } from '@/components/reading-text';
import { Screen } from '@/components/screen';
import { theme } from '@/constants/theme';
import { useLocalization } from '@/hooks/use-localization';
import { useSettings } from '@/hooks/use-settings';
import { settingsStore } from '@/services/settings-store';
import { lokanitiService } from '@/services/lokaniti';

function Option({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="radio" accessibilityState={{ checked: selected }} accessibilityLabel={label}
    onPress={onPress} style={({ pressed }) => [styles.option, { opacity: pressed ? 0.6 : 1 }]}>
    <AppText style={styles.label}>{label}</AppText>
    <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={24} color={theme.colors.text} />
  </Pressable>;
}
export default function SettingsScreen() {
  const settings = useSettings();
  const { t, content } = useLocalization();
  const preview = lokanitiService.getReadableVerses()[0];
  return <Screen hasHeader>
    <View style={styles.section}>
      <AppText variant="heading" accessibilityRole="header">{t('settings.language')}</AppText>
      {(['my', 'en'] as const).map((language) => <Option key={language} label={t(`settings.${language}`)} selected={settings.language === language}
        onPress={() => { void settingsStore.update({ language }); }} />)}
    </View>
    <View style={styles.section}>
      <AppText variant="heading" accessibilityRole="header">{t('settings.fontSize')}</AppText>
      {(['small', 'medium', 'large'] as const).map((readingSize) => <Option key={readingSize} label={t(`settings.${readingSize}`)} selected={settings.readingSize === readingSize}
        onPress={() => { void settingsStore.update({ readingSize }); }} />)}
    </View>
    <ReminderSettings />
    <View style={styles.preview}>
      <AppText variant="heading">{t('settings.preview')}</AppText>
      <ReadingText baseSize={20} baseLineHeight={40}>{preview ? content(preview) : t('common.noContent')}</ReadingText>
    </View>
    {settings.error === 'save' && <View>
      <AppText accessibilityRole="alert">{t('settings.saveError')}</AppText>
      <ActionButton icon="refresh" label={t('settings.retrySave')} showLabel onPress={() => { void settingsStore.save(); }} />
    </View>}
    <ActionButton icon="information-circle-outline" label={t('settings.about')} showLabel onPress={() => router.push('/about')} />
  </Screen>;
}
const styles = StyleSheet.create({
  section: { gap: theme.spacing.sm },
  option: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, padding: theme.spacing.md, backgroundColor: theme.colors.surface, borderRadius: theme.radius.sm },
  label: { flex: 1 },
  preview: { gap: theme.spacing.md, padding: theme.spacing.lg, borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.colors.accent },
});

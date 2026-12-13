import { useReminders } from '@/hooks/use-reminders';
import { View } from 'react-native';
import { useLocalization } from '@/hooks/use-localization';
import { useSettings } from '@/hooks/use-settings';
import { settingsStore } from '@/services/settings-store';
import { AppText } from '@/components/app-text';
import { ActionButton } from '@/components/action-button';
import i18n from '@/services/i18n';
import { useEffect } from 'react';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { theme } from '@/constants/theme';

void SplashScreen.preventAutoHideAsync().catch(console.warn);

export const unstable_settings = { initialRouteName: '(tabs)' };

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: theme.colors.text,
    background: theme.colors.background,
    card: theme.colors.background,
    text: theme.colors.text,
    border: theme.colors.surface,
    notification: theme.colors.gold,
  },
};

export default function RootLayout() {
  const settings = useSettings();
  const { t } = useLocalization();
  const [loaded, error] = useFonts({
    NotoSansMyanmar: require('../../assets/fonts/NotoSansMyanmar-Regular.ttf'),
    ...Ionicons.font,
  });

  useReminders(loaded && settings.ready, settings.language);
  useEffect(() => {
    if ((loaded && (settings.ready || settings.error === 'load')) || error) void SplashScreen.hideAsync().catch(console.warn);
  }, [loaded, error, settings.ready, settings.error]);

  if (error) throw error;
  if (!loaded) return null;
  if (!settings.ready) {
    if (settings.error !== 'load') return null;
    // The stored language is unknown after a read failure, so offer both languages.
    return <View style={{ flex: 1, justifyContent: 'center', padding: theme.spacing.lg, backgroundColor: theme.colors.background }}>
      <AppText>{i18n.t('settings.loadError', { lng: 'my' })}</AppText>
      <AppText>{i18n.t('settings.loadError', { lng: 'en' })}</AppText>
      <ActionButton icon="refresh" showLabel label={`${i18n.t('common.retry', { lng: 'my' })} / ${i18n.t('common.retry', { lng: 'en' })}`}
        onPress={() => { void settingsStore.initialize().catch(() => undefined); }} />
    </View>;
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style="dark" />
      <Stack screenOptions={{
        contentStyle: { backgroundColor: theme.colors.background },
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.text,
        headerShadowVisible: false,
        headerBackTitle: t('common.back'),
        headerTitleStyle: { fontFamily: theme.typography.fontFamily },
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="chapter/[id]" options={{ title: t('navigation.chapters') }} />
        <Stack.Screen name="verse/[id]" options={{ title: t('common.appName') }} />
        <Stack.Screen name="about" options={{ title: t('settings.about') }} />
        <Stack.Screen name="settings" options={{ title: t('navigation.settings') }} />
      </Stack>
    </ThemeProvider>
  );
}

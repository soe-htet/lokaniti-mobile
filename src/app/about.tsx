import Constants from 'expo-constants';
import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { useLocalization } from '@/hooks/use-localization';

export default function AboutScreen() {
  const { t, number } = useLocalization();
  return <Screen hasHeader>
    <AppText variant="title" accessibilityRole="header">{t('common.appName')}</AppText>
    <AppText>{t('common.subtitle')}</AppText>
    <AppText>{t('settings.aboutText')}</AppText>
    <AppText>{t('settings.version', { version: Constants.expoConfig?.version ? number(Constants.expoConfig.version) : t('settings.unknownVersion') })}</AppText>
  </Screen>;
}

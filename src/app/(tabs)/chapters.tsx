import { useLocalization } from '@/hooks/use-localization';
import { AppText } from '@/components/app-text';
import { ChapterRow } from '@/components/chapter-row';
import { Screen } from '@/components/screen';
import { lokanitiService } from '@/services/lokaniti';

// Minimal destination for Home's “view all”; full browsing belongs to Step 3.
export default function ChaptersScreen() {
  const { t } = useLocalization();
  return <Screen>
    <AppText variant="title" accessibilityRole="header">{t('navigation.chapters')}</AppText>
    {lokanitiService.getChapters().map((chapter) => <ChapterRow key={chapter.id} chapter={chapter} />)}
  </Screen>;
}

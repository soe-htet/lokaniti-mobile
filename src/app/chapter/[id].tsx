import { ReadingText } from '@/components/reading-text';
import { useLocalization } from '@/hooks/use-localization';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { ActionButton } from '@/components/action-button';
import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { theme } from '@/constants/theme';
import { lokanitiService } from '@/services/lokaniti';

export default function ChapterScreen() {
  const { t, chapterTitle, sectionTitle, content } = useLocalization();
  const { id } = useLocalSearchParams<{ id: string }>();
  const chapter = typeof id === 'string' ? lokanitiService.getChapter(Number(id)) : undefined;
  if (!chapter) return <Screen hasHeader>
    <AppText>{t('chapters.notFound')}</AppText>
    <ActionButton icon="home-outline" label={t('navigation.home')} showLabel onPress={() => router.replace('/')} />
  </Screen>;

  return <Screen hasHeader>
    <AppText variant="title" accessibilityRole="header">{chapterTitle(chapter)}</AppText>
    {chapter.verses.map((verse) => <Pressable key={verse.id} accessibilityRole="button"
      onPress={() => router.push({ pathname: '/verse/[id]', params: { id: verse.id } })}
      style={({ pressed }) => [styles.verse, { opacity: pressed ? 0.6 : 1 }]}>
      <AppText>{sectionTitle(verse)}</AppText>
      <ReadingText numberOfLines={2}>{content(verse) || t('common.missingText')}</ReadingText>
    </Pressable>)}
  </Screen>;
}
const styles = StyleSheet.create({
  verse: { padding: theme.spacing.md, gap: theme.spacing.sm, borderRadius: theme.radius.sm, backgroundColor: theme.colors.surface, minHeight: 48 },
});

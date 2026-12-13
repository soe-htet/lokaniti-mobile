import { ReadingText } from '@/components/reading-text';
import i18n from '@/services/i18n';
import { useLocalization } from '@/hooks/use-localization';
import { useCallback } from 'react';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { ActionButton } from '@/components/action-button';
import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { VerseActions } from '@/components/verse-actions';
import { theme } from '@/constants/theme';
import { lokanitiService } from '@/services/lokaniti';
import { readingStore } from '@/services/reading-store';
import { sectionNavigation } from '@/utils/wisdom';

export default function VerseScreen() {
  const { t, number, chapterTitle, sectionTitle } = useLocalization();
  const { id } = useLocalSearchParams<{ id: string }>();
  const verse = typeof id === 'string' ? lokanitiService.getVerse(id) : undefined;
  const chapter = verse && lokanitiService.getChapterForVerse(verse.id);
  const section = chapter && verse && sectionNavigation(chapter, verse.id);

  useFocusEffect(useCallback(() => {
    if (!verse) return;
    let active = true;
    const save = () => {
      if (!active) return;
      void readingStore.setLastRead(verse.id).catch(() => {
        if (!active) return;
        Alert.alert(i18n.t('reader.saveError'), i18n.t('reader.saveHint'), [
          { text: i18n.t('common.cancel'), style: 'cancel' }, { text: i18n.t('common.retry'), onPress: save },
        ]);
      });
    };
    save();
    return () => { active = false; };
  }, [verse]));

  if (!verse || !chapter || !section) return <Screen hasHeader>
    <AppText>{t('reader.notFound')}</AppText>
    <ActionButton icon="home-outline" label={t('navigation.home')} showLabel onPress={() => router.replace('/')} />
  </Screen>;

  const positionLabel = t('reader.position', { position: number(section.position), total: number(section.total) });
  // Updating the current route retains the original caller beneath the reader.
  const openSection = (nextId: string | undefined) => {
    if (nextId) router.setParams({ id: nextId });
  };

  return <Screen hasHeader scrollKey={verse.id}
    fixedHeader={<View style={styles.readerHeader}>
      <AppText accessibilityLiveRegion="polite">{positionLabel}</AppText>
      <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel={t('reader.positionLabel')}
        accessibilityValue={{ min: 1, max: section.total, now: section.position, text: positionLabel }}>
        <View style={[styles.progress, { width: `${section.position / section.total * 100}%` }]} />
      </View>
    </View>}
    footer={<View style={styles.footer}>
      <View style={styles.control}>
        <ActionButton icon="arrow-back" label={t('reader.previous')} showLabel disabled={!section.previous}
          onPress={() => openSection(section.previous?.id)} />
      </View>
      <View style={styles.control}>
        <ActionButton icon="arrow-forward" label={t('reader.next')} showLabel disabled={!section.next}
          onPress={() => openSection(section.next?.id)} />
      </View>
    </View>}>
    <Stack.Screen options={{ title: chapterTitle(chapter) }} />
    <AppText variant="title" accessibilityRole="header">{sectionTitle(verse)}</AppText>
    <VerseActions verse={verse} chapter={chapter} bilingual />
    {verse.myanmar && <ReadingText selectable baseSize={20} baseLineHeight={40}>{verse.myanmar}</ReadingText>}
    {verse.english && <ReadingText selectable>{verse.english}</ReadingText>}
    {!verse.myanmar && !verse.english && <AppText>{t('common.missingText')}</AppText>}
    {(verse.myanmarExplanation || verse.englishExplanation) && <View style={styles.explanation}>
      <AppText variant="heading" accessibilityRole="header">{t('reader.explanation')}</AppText>
      {verse.myanmarExplanation && <ReadingText selectable>{verse.myanmarExplanation}</ReadingText>}
      {verse.englishExplanation && <ReadingText selectable>{verse.englishExplanation}</ReadingText>}
    </View>}
  </Screen>;
}
const styles = StyleSheet.create({
  readerHeader: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.md, gap: theme.spacing.sm },
  track: { height: 3, borderRadius: theme.radius.sm, backgroundColor: theme.colors.surface, overflow: 'hidden' },
  progress: { height: '100%', backgroundColor: theme.colors.accent },
  footer: { width: '100%', maxWidth: 720, alignSelf: 'center', flexDirection: 'row', gap: theme.spacing.sm, padding: theme.spacing.sm, borderTopWidth: 1, borderTopColor: theme.colors.surface, backgroundColor: theme.colors.background },
  control: { flex: 1, backgroundColor: theme.colors.surface, borderRadius: theme.radius.sm },
  explanation: { gap: theme.spacing.md, paddingTop: theme.spacing.lg, borderTopWidth: 1, borderTopColor: theme.colors.accent },
});

import { memo } from 'react';
import { router } from 'expo-router';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/action-button';
import { AppText } from '@/components/app-text';
import { ReadingText } from '@/components/reading-text';
import { theme } from '@/constants/theme';
import { useLocalization } from '@/hooks/use-localization';
import { lokanitiService } from '@/services/lokaniti';
import { matchPreview, type SearchResult } from '@/services/search';
import type { Verse } from '@/types/lokaniti';

type Props = { verse: Verse; match?: SearchResult; onRemove?: (id: string) => void };
export const VerseCard = memo(function VerseCard({ verse, match, onRemove }: Props) {
  const { t, chapterTitle, sectionTitle, content } = useLocalization();
  const chapter = lokanitiService.getChapterForVerse(verse.id);
  if (!chapter) return null;
  const preview = match && matchPreview(match);
  return <View style={styles.card}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${chapterTitle(chapter)} · ${sectionTitle(verse)}. ${preview ? preview.before + preview.match + preview.after : content(verse) || t('common.missingText')}`}
      accessibilityHint={t('reader.open')}
      onPress={() => { Keyboard.dismiss(); router.push({ pathname: '/verse/[id]', params: { id: verse.id } }); }}
      style={({ pressed }) => [styles.body, { opacity: pressed ? 0.6 : 1 }]}>
      <AppText>{chapterTitle(chapter)}</AppText>
      <AppText style={styles.section}>{sectionTitle(verse)}</AppText>
      {preview && <>
        {match?.kind === 'title' && <AppText style={styles.section}>{t('search.chapterMatch')}</AppText>}
        <ReadingText numberOfLines={4}>
          {preview.before}<Text style={styles.highlight}>{preview.match}</Text>{preview.after}
        </ReadingText>
      </>}
      {(!match || match.kind === 'title') && <ReadingText numberOfLines={3}>{content(verse) || t('common.missingText')}</ReadingText>}
    </Pressable>
    {onRemove && <View style={styles.remove}>
      <ActionButton icon="bookmark" label={`${t('bookmarks.remove')} · ${sectionTitle(verse)}`} selected onPress={() => onRemove(verse.id)} />
    </View>}
  </View>;
});
const styles = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: theme.colors.surface, borderRadius: theme.radius.md },
  body: { flex: 1, minHeight: 48, padding: theme.spacing.md, gap: theme.spacing.sm },
  section: { fontSize: 13, lineHeight: 26 },
  highlight: { backgroundColor: theme.colors.gold, color: theme.colors.text },
  remove: { paddingTop: theme.spacing.sm, paddingRight: theme.spacing.xs, justifyContent: 'flex-start' },
});

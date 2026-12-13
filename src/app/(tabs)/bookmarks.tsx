import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { BookmarkToolbar } from '@/components/bookmark-toolbar';
import { ActionButton } from '@/components/action-button';
import { AppText } from '@/components/app-text';
import { VerseCard } from '@/components/verse-card';
import { VerseListScreen } from '@/components/verse-list-screen';
import { theme } from '@/constants/theme';
import { useLocalization } from '@/hooks/use-localization';
import { useReadingState } from '@/hooks/use-reading-state';
import { bookmarkedVerses, type BookmarkSort } from '@/services/bookmarks';
import i18n from '@/services/i18n';
import { readingStore } from '@/services/reading-store';

export default function BookmarksScreen() {
  const { t } = useLocalization();
  const { bookmarks, bookmarkTimes, ready, error } = useReadingState();
  const [sort, setSort] = useState<BookmarkSort>('recent');
  const verses = useMemo(() => bookmarkedVerses(bookmarks, bookmarkTimes, sort), [bookmarks, bookmarkTimes, sort]);
  const remove = useCallback((id: string) => {
    void readingStore.removeBookmark(id).catch(() => Alert.alert(i18n.t('bookmarks.saveError'), i18n.t('common.tryAgain')));
  }, []);
  return <VerseListScreen title={t('navigation.bookmarks')} data={verses}
    keyExtractor={(verse) => verse.id} renderItem={({ item }) => <VerseCard verse={item} onRemove={remove} />}
    header={ready && <BookmarkToolbar count={verses.length} sort={sort} onChange={setSort} />}
    ListEmptyComponent={!ready ? error ? <View style={styles.empty}>
      <AppText accessibilityRole="alert">{t('common.savedDataError')}</AppText>
      <ActionButton icon="refresh" label={t('common.retry')} showLabel onPress={() => { void readingStore.initialize().catch(() => undefined); }} />
    </View> : <ActivityIndicator accessibilityLabel={t('common.loading')} color={theme.colors.text} /> : <View style={styles.empty}>
      <AppText variant="heading">{t('bookmarks.emptyTitle')}</AppText>
      <AppText>{t('bookmarks.emptyHint')}</AppText>
    </View>} />;
}
const styles = StyleSheet.create({
  empty: { gap: theme.spacing.md, paddingVertical: theme.spacing.lg },
});

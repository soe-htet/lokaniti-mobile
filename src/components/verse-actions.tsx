import { useLocalization } from '@/hooks/use-localization';
import i18n from '@/services/i18n';
import { Alert, Share, StyleSheet, View } from 'react-native';
import { ActionButton } from '@/components/action-button';
import { useReadingState } from '@/hooks/use-reading-state';
import { readingStore } from '@/services/reading-store';
import type { Chapter, Verse } from '@/types/lokaniti';
import { shareMessage, verseText } from '@/utils/wisdom';

export function VerseActions({ verse, chapter, bilingual = false }: { verse: Verse; chapter: Chapter; bilingual?: boolean }) {
  const { t, language } = useLocalization();
  const { bookmarks, ready } = useReadingState();
  const saved = bookmarks.includes(verse.id);
  return <View style={styles.actions}>
    <ActionButton icon={saved ? 'bookmark' : 'bookmark-outline'}
      label={saved ? t('bookmarks.remove') : t('bookmarks.add')} selected={saved} disabled={!ready}
      onPress={() => { void readingStore.toggleBookmark(verse.id).catch(() => Alert.alert(i18n.t('bookmarks.saveError'), i18n.t('common.tryAgain'))); }} />
    <ActionButton icon="share-outline" label={t('reader.share')} disabled={!verseText(verse)}
      onPress={() => { void Share.share({ message: shareMessage(verse, chapter, language, bilingual), title: t('common.appName') }).catch(() => Alert.alert(i18n.t('reader.shareError'), i18n.t('common.tryAgain'))); }} />
  </View>;
}
const styles = StyleSheet.create({ actions: { flexDirection: 'row' } });

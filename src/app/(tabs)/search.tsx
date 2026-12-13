import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { ActionButton } from '@/components/action-button';
import { AppText } from '@/components/app-text';
import { VerseCard } from '@/components/verse-card';
import { VerseListScreen } from '@/components/verse-list-screen';
import { theme } from '@/constants/theme';
import { useLocalization } from '@/hooks/use-localization';
import { normalizeSearchQuery, searchVerses, type SearchResult } from '@/services/search';

export default function SearchScreen() {
  const { t, number } = useLocalization();
  // The tab stays mounted beneath the reader; query/results survive Back and language changes.
  const [query, setQuery] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const results = useMemo(() => searchVerses(query), [query]);
  const hasQuery = !!normalizeSearchQuery(query);
  return <VerseListScreen<SearchResult> title={t('navigation.search')} data={results}
    keyExtractor={(item) => item.verse.id}
    renderItem={({ item }) => <VerseCard verse={item.verse} match={item} />}
    header={<>
      <View style={styles.inputRow}>
        <Ionicons name="search-outline" size={22} color={theme.colors.text} />
        <TextInput ref={input} value={query} onChangeText={setQuery} style={styles.input}
          placeholder={t('search.placeholder')} accessibilityLabel={t('search.inputLabel')}
          placeholderTextColor={theme.colors.text} selectionColor={theme.colors.gold}
          autoCorrect={false} autoCapitalize="none" returnKeyType="search" />
        {!!query && <ActionButton icon="close-circle-outline" label={t('search.clear')}
          onPress={() => { setQuery(''); input.current?.focus(); }} />}
      </View>
      {hasQuery && <AppText accessibilityLiveRegion="polite">{t('search.results', { number: number(results.length) })}</AppText>}
    </>}
    ListEmptyComponent={<View style={styles.empty}>
      <AppText variant="heading">{t(hasQuery ? 'search.noResults' : 'search.initialTitle')}</AppText>
      <AppText>{t(hasQuery ? 'search.noResultsHint' : 'search.initialHint')}</AppText>
    </View>} />;
}
const styles = StyleSheet.create({
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingLeft: theme.spacing.md, paddingRight: theme.spacing.xs, borderRadius: theme.radius.sm, backgroundColor: theme.colors.surface },
  input: { flex: 1, minWidth: 0, minHeight: 56, paddingVertical: theme.spacing.sm, color: theme.colors.text, fontFamily: theme.typography.fontFamily, fontSize: 16, lineHeight: 30 },
  empty: { gap: theme.spacing.md, paddingVertical: theme.spacing.lg },
});

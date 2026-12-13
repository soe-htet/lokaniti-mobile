import type { ReactNode } from 'react';
import { FlatList, type FlatListProps, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/app-text';
import { theme } from '@/constants/theme';

type Props<T> = FlatListProps<T> & { title: string; header?: ReactNode };
export function VerseListScreen<T>({ title, header, ...props }: Props<T>) {
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    <View style={styles.header}>
      <AppText variant="title" accessibilityRole="header">{title}</AppText>
      {header}
    </View>
    <FlatList {...props} style={styles.list} contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" />
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  header: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: theme.spacing.lg, gap: theme.spacing.md },
  list: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  content: { paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.xxl, gap: theme.spacing.md },
});

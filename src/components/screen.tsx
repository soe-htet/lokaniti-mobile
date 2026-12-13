import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/constants/theme';

type Props = PropsWithChildren<{
  hasHeader?: boolean;
  fixedHeader?: ReactNode;
  footer?: ReactNode;
  scrollKey?: string;
}>;

export function Screen({ children, hasHeader = false, fixedHeader, footer, scrollKey }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={hasHeader ? ['left', 'right', 'bottom'] : ['top', 'left', 'right']}>
      {fixedHeader}
      <ScrollView key={scrollKey} style={styles.scroll} contentContainerStyle={styles.content}>{children}</ScrollView>
      {footer}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl, gap: theme.spacing.lg },
});

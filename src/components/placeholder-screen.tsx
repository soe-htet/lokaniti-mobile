import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/app-text';
import { theme } from '@/constants/theme';

type Props = { title: string; subtitle: string; description: string; action?: ReactNode; hasHeader?: boolean };

export function PlaceholderScreen({ title, subtitle, description, action, hasHeader = false }: Props) {
  return (
    <SafeAreaView style={styles.screen} edges={hasHeader ? ['left', 'right', 'bottom'] : ['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.title}>
            <AppText variant="title" accessibilityRole="header">{title}</AppText>
            <AppText>{subtitle}</AppText>
          </View>
          {action}
        </View>
        <View style={styles.card}>
          <View style={styles.rule} />
          <AppText>{description}</AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg, gap: theme.spacing.xl, width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  title: { flex: 1 },
  card: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.md, padding: theme.spacing.lg, gap: theme.spacing.md },
  rule: { width: 40, height: 3, backgroundColor: theme.colors.gold, borderRadius: theme.radius.sm },
});

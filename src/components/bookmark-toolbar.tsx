import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/app-text';
import { theme } from '@/constants/theme';
import { useLocalization } from '@/hooks/use-localization';
import type { BookmarkSort } from '@/services/bookmarks';

type Props = { count: number; sort: BookmarkSort; onChange: (sort: BookmarkSort) => void };
const { colors, spacing, radius } = theme;

export function BookmarkToolbar({ count, sort, onChange }: Props) {
  const { t, number } = useLocalization();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const label = t(sort === 'recent' ? 'bookmarks.recentShort' : 'bookmarks.bookShort');

  return (
    <View style={styles.toolbar}>
      <AppText style={styles.small} accessibilityLiveRegion="polite">
        {t('bookmarks.savedCount', { number: number(count) })}
      </AppText>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
        accessibilityLabel={[t('bookmarks.sort'), label].join(', ')}
        onPress={() => setOpen(true)} style={({ pressed }) => [styles.selector, pressed && styles.highlight]}>
        <Ionicons name="swap-vertical" size={17} color={colors.text} />
        <AppText style={styles.small}>{label}</AppText>
        <Ionicons name="chevron-down" size={14} color={colors.text} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.overlay} accessibilityViewIsModal onAccessibilityEscape={close}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.cancel')}
            style={styles.backdrop} onPress={close} />
          <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.sheet}>
            <View style={styles.handle} />
            <ScrollView contentContainerStyle={styles.options} bounces={false}>
              <AppText accessibilityRole="header" variant="heading" style={styles.heading}>
                {t('bookmarks.sort')}
              </AppText>
              {(['recent', 'book'] as const).map(value => {
                const selected = value === sort;
                const title = t(`bookmarks.${value}`);
                return (
                  <Pressable key={value} accessibilityRole="radio" accessibilityLabel={title}
                    accessibilityState={{ checked: selected }}
                    onPress={() => { onChange(value); close(); }}
                    style={({ pressed }) => [styles.row, (selected || pressed) && styles.highlight]}>
                    <Ionicons name={value === 'recent' ? 'time-outline' : 'book-outline'}
                      size={22} color={colors.text} />
                    <AppText style={styles.title}>{title}</AppText>
                    {selected && <Ionicons name="checkmark" size={22} color={colors.text} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  small: { fontSize: 14, lineHeight: 28, flexShrink: 1 },
  selector: { flexDirection: 'row', alignItems: 'center', minHeight: 48, flexShrink: 1,
    gap: spacing.xs, paddingHorizontal: spacing.sm, borderRadius: radius.sm },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.text, opacity: 0.38 },
  sheet: { backgroundColor: colors.background, maxHeight: '85%', paddingTop: spacing.md,
    borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', backgroundColor: colors.accent },
  options: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: spacing.md,
    paddingBottom: spacing.lg, gap: spacing.sm },
  heading: { paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md,
    borderRadius: radius.sm, minHeight: 56 },
  title: { flex: 1 },
  highlight: { backgroundColor: colors.surface },
});

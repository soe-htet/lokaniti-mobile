import { useLocalization } from '@/hooks/use-localization';
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText } from "@/components/app-text";
import { theme } from "@/constants/theme";
import type { Chapter } from "@/types/lokaniti";

export function ChapterRow({ chapter }: { chapter: Chapter }) {
  const { t, language, number, chapterTitle } = useLocalization();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[chapterTitle(chapter), language === 'my' ? chapter.titleEnglish : chapter.titleMyanmar]
        .filter(Boolean)
        .join(", ")}
      onPress={() =>
        router.push({ pathname: "/chapter/[id]", params: { id: chapter.id } })
      }
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Ionicons name="book-outline" size={24} color={theme.colors.text} />
      <View style={styles.copy}>
        <AppText>{chapterTitle(chapter)}</AppText>
        {(language === 'my' ? chapter.titleEnglish : chapter.titleMyanmar)?.trim() && (
          <AppText style={styles.count}>{language === 'my' ? chapter.titleEnglish : chapter.titleMyanmar}</AppText>
        )}
        <AppText style={styles.count}>
          {t('chapters.sections', { number: number(chapter.verses.length) })}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={20} color={theme.colors.text} />
    </Pressable>
  );
}
const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    minHeight: 72,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface,
  },
  copy: { flex: 1 },
  count: { fontSize: 13, lineHeight: 26 },
});

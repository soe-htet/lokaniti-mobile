import { ReadingText } from '@/components/reading-text';
import { useLocalization } from '@/hooks/use-localization';
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { ActionButton } from "@/components/action-button";
import { AppText } from "@/components/app-text";
import { ChapterRow } from "@/components/chapter-row";
import { Screen } from "@/components/screen";
import { VerseActions } from "@/components/verse-actions";
import { theme } from "@/constants/theme";
import { useDailyVerse } from "@/hooks/use-daily-verse";
import { useReadingState } from "@/hooks/use-reading-state";
import { lokanitiService } from "@/services/lokaniti";
import { readingStore } from "@/services/reading-store";
import {
  randomVerse,
} from "@/utils/wisdom";

export default function HomeScreen() {
  const { t, chapterTitle, sectionTitle, content } = useLocalization();
  const daily = useDailyVerse();
  const dailyChapter = daily && lokanitiService.getChapterForVerse(daily.id);
  const { lastReadId, ready, error } = useReadingState();
  const lastRead = lastReadId
    ? lokanitiService.getVerse(lastReadId)
    : undefined;
  const lastChapter =
    lastRead && lokanitiService.getChapterForVerse(lastRead.id);
  const openVerse = (id: string) =>
    router.push({ pathname: "/verse/[id]", params: { id } });

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText variant="title" accessibilityRole="header">
            {t('common.appName')}
          </AppText>
          <AppText style={styles.subtitle}>{t('common.subtitle')}</AppText>
        </View>
        <ActionButton
          icon="settings-outline"
          label={t('home.openSettings')}
          onPress={() => router.push("/settings")}
        />
      </View>

      <View style={styles.daily}>
        <View style={styles.rule} />
        <AppText variant="heading" accessibilityRole="header">
          {t('home.daily')}
        </AppText>
        {daily && dailyChapter ? (
          <>
            <AppText style={styles.metadata}>
              {chapterTitle(dailyChapter)} · {sectionTitle(daily)}
            </AppText>
            <ReadingText
              baseSize={19} baseLineHeight={38}
              numberOfLines={6}
              ellipsizeMode="tail"
            >
              {content(daily)}
            </ReadingText>
            <View style={styles.actions}>
              <ActionButton
                icon="arrow-forward"
                label={t('home.readVerse')}
                showLabel
                onPress={() => openVerse(daily.id)}
              />
              <VerseActions verse={daily} chapter={dailyChapter} />
            </View>
          </>
        ) : (
          <AppText>{t('common.noContent')}</AppText>
        )}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('home.random')}
        onPress={() => {
          const verse = randomVerse(lokanitiService.getReadableVerses());
          if (verse) openVerse(verse.id);
        }}
        style={({ pressed }) => [styles.random, { opacity: pressed ? 0.6 : 1 }]}
      >
        <View style={styles.icon}>
          <Ionicons name="shuffle" size={26} color={theme.colors.text} />
        </View>
        <View style={styles.flex}>
          <AppText variant="heading">{t('home.readVerse')}</AppText>
          <AppText style={styles.subtitle}>{t('home.random')}</AppText>
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.colors.text} />
      </Pressable>

      {ready && lastRead && lastChapter && (
        <View style={styles.section}>
          <AppText variant="heading" accessibilityRole="header">
            {t('home.continue')}
          </AppText>
          <Pressable
            accessibilityRole="button"
            onPress={() => openVerse(lastRead.id)}
            style={({ pressed }) => [
              styles.resume,
              { opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={styles.flex}>
              <AppText>
                {chapterTitle(lastChapter)} · {sectionTitle(lastRead)}
              </AppText>
              <ReadingText numberOfLines={2} baseSize={14} baseLineHeight={28}>
                {content(lastRead) ||
                  t('common.missingText')}
              </ReadingText>
            </View>
            <Ionicons
              name="arrow-forward"
              size={22}
              color={theme.colors.text}
            />
          </Pressable>
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText variant="heading" accessibilityRole="header">
            {t('navigation.chapters')}
          </AppText>
          <ActionButton
            icon="arrow-forward"
            label={t('home.viewAll')}
            showLabel
            onPress={() => router.navigate("/chapters")}
          />
        </View>
        {lokanitiService
          .getChapters()
          .slice(0, 3)
          .map((chapter) => (
            <ChapterRow key={chapter.id} chapter={chapter} />
          ))}
      </View>

      {error && (
        <View style={styles.section}>
          <AppText accessibilityRole="alert">{t('common.savedDataError')}</AppText>
          <ActionButton
            icon="refresh"
            label={t('common.retry')}
            showLabel
            onPress={() => {
              void readingStore.initialize().catch(() => undefined);
            }}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: theme.spacing.sm },
  subtitle: { fontSize: 14, lineHeight: 28 },
  daily: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  rule: {
    height: 3,
    width: 40,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.gold,
  },
  metadata: { fontSize: 14, lineHeight: 28 },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.accent,
    paddingTop: theme.spacing.sm,
  },
  random: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  icon: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
  },
  section: { gap: theme.spacing.md },
  sectionHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.sm,
  },
  resume: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.accent,
    borderRadius: theme.radius.sm,
  },
});

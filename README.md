# Lokaniti (လောကနီတိ)

Offline Expo + TypeScript mobile application. Step 2 adds Home with daily wisdom, random reading, bookmarks, native sharing, continue reading, and chapter previews. Minimal chapter and verse routes support these actions. Step 4 adds application-wide Myanmar/English settings, reading sizes, and About. Step 5 adds local multilingual Search and a sortable Bookmarks list.

## Development

```sh
npm ci
npm start
npm run typecheck
npm run lint
node --test tests/home-logic.test.cjs
npx expo install --check
npx expo-doctor
```

Use a device for manual testing. No backend, account, environment secrets, or files from another project are required. EAS and CI/CD are not configured.

## Structure

- `src/app/`: Expo Router stack, tabs, and Settings.
- `src/components/`: shared text and safe-area placeholder layout.
- `src/constants/theme.ts`: semantic light palette, typography, spacing, and radii. Dark mode is not enabled.
- `src/types/lokaniti.ts`: readonly types matching the bundled JSON.
- `src/services/lokaniti.ts`: synchronous chapter/verse access. Missing IDs return `undefined`; chapter verse lists return `[]` for missing chapters.
- `src/services/storage.ts`: namespaced AsyncStorage string operations; errors propagate to callers. The shared reading store persists bookmark IDs and the last-read ID.
- `src/services/reading-store.ts`: shared subscribed state, safe hydration, serialized persistence, and retryable failures.
- `src/hooks/use-daily-verse.ts` and `src/utils/wisdom.ts`: deterministic local-calendar selection, midnight/foreground refresh, and source labels.
- `src/data/lokaniti.json`: original content, unchanged (7 chapters, 167 verses).
- `assets/fonts/`: bundled Noto Sans Myanmar and its SIL Open Font License, loaded without network access.

The `@/` alias resolves exclusively to `src/`. Assets and configuration remain at the project root. Starter launcher/splash artwork is retained pending app branding.

## Content and typography

The original JSON metadata warns that the source may contain Zawgyi text. No conversion, translation, normalization, or content additions have been performed. The interface uses Unicode Burmese with generous line spacing; source encoding needs a separate content review before implementing the reader. Noto Sans Myanmar Regular comes from https://github.com/notofonts/noto-fonts/tree/main/hinted/ttf/NotoSansMyanmar and is distributed under `assets/fonts/OFL.txt`.

## Manual checks

Open all four tabs, confirm Burmese labels and safe-area spacing, open Settings from Home, and return using Back. Repeat offline, with larger device text, and on both Android and iOS. Device rendering and navigation require manual verification; no emulator or automated UI tests are used.

## Home behavior

The daily selection cycles through the 165 records with verse text, using the local calendar day ordinal modulo the list length. The two textless records remain untouched and accessible through chapters. Chapter titles missing from the source use a numeric chapter label. No title or verse content is invented. The daily card shows up to six lines; Read more opens the complete original text and explanations.

Bookmarks use `@lokaniti/bookmarks`; last reading position uses `@lokaniti/last-read`. The shared store waits for hydration and serializes writes, applying bookmark changes optimistically and rolling back if persistence fails. Unknown saved IDs are ignored. Continue reading appears only after a valid verse has been opened and saved. Bookmarks can be toggled on Home and the verse detail route and removed directly from the Bookmarks tab.

Manual Step 2 checks: open daily/random verses, return to Home to check Continue reading, toggle a bookmark in both locations and restart, share a verse, open all chapter links, and open Settings. Check the daily selection across local midnight and foregrounding after a date/timezone change. Check long verses, large text, and a fresh offline launch on Android and iOS. Native share sheets and physical-device persistence still need manual verification.

The logic tests cover date cycling/DST, random selections, share text, persistence restart behavior, concurrent writes, invalid IDs, and failure recovery. They do not launch a mobile runtime or perform UI tests. Expo regenerates typed route declarations when `npm start` runs after adding routes.

## Settings and localization (Step 4)

`src/locales/my.json` and `src/locales/en.json` contain the UI translations, bundled locally with i18next/react-i18next. New installations default to Myanmar and Medium reading size. `src/services/settings-store.ts` uses the existing subscribed-store pattern and saves preferences separately under `@lokaniti/settings`. Startup waits for settings hydration before rendering navigation; a read failure offers a bilingual retry screen. Changes apply immediately, writes are serialized, and failed saves offer a retry in Settings.

Home excerpts, chapter previews, chapter titles, numbers, navigation, alerts, accessibility labels, and placeholders follow the selected language. Missing source translations fall back to the available original text. The existing detail reader intentionally displays both Myanmar and English verse text and explanations: those blocks remain bilingual and unmodified. Chapter cards also retain both titles, with the selected language first. Sharing from the detail reader includes both languages and explanations; Home sharing uses the selected language. The JSON has no separate Pali field, and all source strings are preserved unchanged.

`ReadingText` scales only content typography and line height (Small 85%, Medium 100%, Large 120%). Settings includes a live preview from the actual local content. About reads the version from the Expo configuration. Language/size changes do not remount the navigator, change daily selection, or write bookmark/last-read keys.

Manual Step 4 checks: switch both languages from Settings, navigate back through Home/chapter/reader screens, verify bilingual reader content and share payloads, select all three reading sizes, then restart offline to check preferences. Confirm navigation history, daily verse IDs, bookmarks, and Continue Reading remain unchanged. No emulator or automated UI tests were used.

## Search and bookmarks (Step 5)

Search indexes the actual Myanmar/English chapter titles, verse text, and explanation fields once in memory. It uses NFC normalization, case-insensitive partial matching and collapsed query whitespace without changing source strings. Any Pali text within these fields is searchable; this dataset has no separate Pali field. There is no transliteration, accent stripping or Zawgyi conversion. Results prioritize verse content, then explanations, then titles, with original book order as the tie-breaker. Each verse appears once. Previews retain the matched source language and map highlights to the original Unicode text.

Both screens use FlatList and the existing reader route. Search keeps its query while mounted beneath the reader and dismisses the keyboard when opening a result. The reader's Previous/Next actions still update the same route, so Back returns to the originating list.

The existing `@lokaniti/bookmarks` key now accepts `{ version: 2, items: [{ id, addedAt }] }` as well as legacy ID arrays. Legacy timestamps remain `null`; the versioned format is written on the next successful bookmark edit. New bookmarks record device timestamps. Recently Bookmarked sorts known dates newest first, then undated legacy items in book order; equal dates use book order. Original Book Order always follows the JSON. Direct removal is idempotent and uses the shared store, so Home, Reader and Bookmarks remain synchronized. A failed write restores the previous bookmark state and reports a localized error.

Manual Step 5 checks: search in both languages and with partial words, open a result, use Previous/Next, then Back to verify the query remains. Search English while using Myanmar UI and vice versa. Add/remove bookmarks from Home, Reader and Bookmarks, restart offline, verify both sort orders, and check legacy bookmarks remain. Check empty/no-results/loading states, small phones, large reading fonts, and keyboard dismissal. No emulator or automated UI tests were used.

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const ts = require("typescript");

// Load the actual pure TypeScript modules without a mobile runtime or extra test dependency.
const cache = new Map();
function load(name) {
  if (!name.startsWith("@/")) return require(name);
  if (name === "@/services/storage") return { storage: {} };
  if (cache.has(name)) return cache.get(name);
  const file = path.join(__dirname, "../src", name.replace("@/", ""));
  if (name.endsWith(".json")) return JSON.parse(readFileSync(file, "utf8"));
  const source = ts.transpileModule(readFileSync(`${file}.ts`, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const module = { exports: {} };
  vm.runInThisContext(`(function(require, module, exports) {${source}\n})`)(
    load,
    module,
    module.exports,
  );
  cache.set(name, module.exports);
  return module.exports;
}
const { lokanitiService: data } = load("@/services/lokaniti");
const { dailyVerse, localDayNumber, randomVerse, shareMessage, chapterLabel } =
  load("@/utils/wisdom");
const { createReadingStore } = load("@/services/reading-store");
const verses = data.getReadableVerses();
const memory = (initial = {}) => {
  const values = new Map(Object.entries(initial));
  return {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => {
      values.set(key, value);
    },
  };
};

test("daily selection is stable all day and cycles every available verse exactly once", () => {
  assert.equal(verses.length, 165);
  const seen = new Set();
  for (let day = 0; day < verses.length; day++) {
    const morning = new Date(2026, 0, 1 + day, 0, 0);
    const evening = new Date(2026, 0, 1 + day, 23, 59);
    assert.equal(
      dailyVerse(verses, morning).id,
      dailyVerse(verses, evening).id,
    );
    seen.add(dailyVerse(verses, morning).id);
  }
  assert.equal(seen.size, verses.length);
  assert.equal(
    dailyVerse(verses, new Date(2026, 0, 1)).id,
    dailyVerse(verses, new Date(2026, 0, 1 + verses.length)).id,
  );
  assert.equal(dailyVerse([], new Date()), undefined);
});

test("local calendar ordinal handles DST, year boundaries and leap days", () => {
  for (const zone of ["Pacific/Auckland", "America/New_York", "UTC"]) {
    const original = process.env.TZ;
    process.env.TZ = zone;
    try {
      for (const [year, month, day] of [
        [2026, 8, 27],
        [2026, 3, 5],
        [2026, 2, 8],
        [2026, 10, 1],
        [2026, 11, 31],
        [2028, 1, 29],
      ]) {
        assert.equal(
          localDayNumber(new Date(year, month, day + 1)) -
            localDayNumber(new Date(year, month, day)),
          1,
        );
      }
      const date = new Date(2026, 11, 11, 0, 1);
      assert.equal(localDayNumber(date), Date.UTC(2026, 11, 11) / 86400000);
    } finally {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    }
  }
});

test("random selections and chapter lookup always resolve real content", () => {
  for (let i = 0; i < 1000; i++) {
    const verse = randomVerse(verses);
    assert.ok(verse.myanmar || verse.english);
    assert.ok(data.getChapterForVerse(verse.id).verses.includes(verse));
  }
  assert.equal(randomVerse([]), undefined);
});

test("sharing preserves original text and identifies the source", () => {
  const verse = verses[0];
  const chapter = data.getChapterForVerse(verse.id);
  const message = shareMessage(verse, chapter);
  assert.ok(message.startsWith(verse.myanmar));
  assert.ok(message.includes(chapterLabel(chapter)));
  assert.ok(message.includes("အပိုဒ် ၁"));
  assert.ok(message.includes("လောကနီတိ"));
  assert.equal(
    chapterLabel({ ...data.getChapter(2), titleMyanmar: null, titleEnglish: null }),
    "ကဏ္ဍ (၂)",
  );
  assert.equal(
    chapterLabel({ ...chapter, titleMyanmar: "အခန်း (၁)" }),
    "ကဏ္ဍ (၁)",
  );
  assert.equal(
    chapterLabel({ ...chapter, titleMyanmar: "Source title" }),
    "Source title",
  );
});

test("hydration, concurrent bookmark changes and last-read survive a restart", async () => {
  const persistence = memory({ bookmarks: '["1-1"]' });
  const store = createReadingStore(persistence);
  let updates = 0;
  const unsubscribe = store.subscribe(() => updates++);
  await Promise.all([
    store.toggleBookmark("1-2"),
    store.toggleBookmark("1-3"),
    store.toggleBookmark("1-2"),
    store.setLastRead("1-3"),
    store.setLastRead("1-4"),
  ]);
  assert.deepEqual(store.getSnapshot().bookmarks, ["1-1", "1-3"]);
  assert.equal(store.getSnapshot().lastReadId, "1-4");
  assert.ok(updates > 0);
  unsubscribe();
  const restarted = createReadingStore(persistence);
  await restarted.initialize();
  assert.deepEqual(restarted.getSnapshot(), store.getSnapshot());
});

test("invalid persisted IDs are ignored and a fresh install has no reading progress", async () => {
  for (const raw of ["invalid-json", "{}", '[null,"missing",12]']) {
    const store = createReadingStore(
      memory({ bookmarks: raw, "last-read": "missing" }),
    );
    await store.initialize();
    assert.deepEqual(store.getSnapshot().bookmarks, []);
    assert.equal(store.getSnapshot().lastReadId, null);
  }
  const store = createReadingStore(memory());
  await store.initialize();
  assert.equal(store.getSnapshot().lastReadId, null);
  await assert.rejects(store.setLastRead("missing"));
});

test("failed writes do not change state and do not block later saves", async () => {
  const persistence = memory();
  let fail = true;
  const store = createReadingStore({
    ...persistence,
    setItem: async (key, value) => {
      if (fail) throw new Error("disk error");
      await persistence.setItem(key, value);
    },
  });
  await store.initialize();
  await assert.rejects(store.toggleBookmark("1-1"));
  assert.deepEqual(store.getSnapshot().bookmarks, []);
  fail = false;
  await store.toggleBookmark("1-1");
  assert.deepEqual(store.getSnapshot().bookmarks, ["1-1"]);
});

test("failed hydration can be retried without overwriting saved bookmarks", async () => {
  const persistence = memory({ bookmarks: '["1-1"]' });
  let fail = true;
  const store = createReadingStore({
    ...persistence,
    getItem: async (key) => {
      if (fail) throw new Error("read error");
      return persistence.getItem(key);
    },
  });
  await assert.rejects(store.initialize());
  assert.equal(store.getSnapshot().ready, false);
  fail = false;
  await store.initialize();
  assert.equal(store.getSnapshot().error, null);
  assert.deepEqual(store.getSnapshot().bookmarks, ["1-1"]);
});

test('reader navigation follows every chapter array and stops at its boundaries', () => {
  const { sectionNavigation } = load('@/utils/wisdom');
  for (const chapter of data.getChapters()) {
    chapter.verses.forEach((verse, index) => {
      const section = sectionNavigation(chapter, verse.id);
      assert.equal(section.position, index + 1);
      assert.equal(section.total, chapter.verses.length);
      assert.equal(section.previous, chapter.verses[index - 1]);
      assert.equal(section.next, chapter.verses[index + 1]);
    });
    assert.equal(sectionNavigation(chapter, 'not-a-verse'), undefined);
  }
  const chapter = { ...data.getChapter(1), verses: [
    { ...verses[0], id: 'z-last', number: 900 },
    { ...verses[1], id: 'a-first', number: 2 },
    { ...verses[2], id: 'middle', number: 77 },
  ] };
  assert.equal(sectionNavigation(chapter, 'a-first').previous.id, 'z-last');
  assert.equal(sectionNavigation(chapter, 'a-first').next.id, 'middle');
  const single = sectionNavigation({ ...chapter, verses: [chapter.verses[1]] }, 'a-first');
  assert.equal(single.previous, undefined);
  assert.equal(single.next, undefined);
  assert.equal(single.total, 1);
});

test('localized content and numbers fall back without changing the source', () => {
  const { verseText, verseLabel } = load('@/utils/wisdom');
  const { formatNumber } = load('@/utils/format-number');
  const chapter = data.getChapters()[0];
  const verse = chapter.verses[0];
  assert.equal(chapterLabel(chapter, 'my'), chapter.titleMyanmar);
  assert.equal(chapterLabel(chapter, 'en'), chapter.titleEnglish);
  assert.equal(verseText(verse, 'my'), verse.myanmar);
  assert.equal(verseText(verse, 'en'), verse.english);
  assert.equal(verseText({ ...verse, english: null }, 'en'), verse.myanmar);
  assert.equal(verseText({ ...verse, myanmar: null }, 'my'), verse.english);
  assert.equal(chapterLabel({ ...chapter, titleEnglish: null }, 'en'), chapter.titleMyanmar);
  assert.equal(formatNumber(2040, 'my'), '၂၀၄၀');
  assert.equal(formatNumber(2040, 'en'), '2040');
  assert.equal(verseLabel(verse, 'en'), `Section ${verse.number}`);
  assert.equal(shareMessage(verse, chapter, 'en').startsWith(verse.english), true);
  for (const language of ['my', 'en']) {
    const shared = shareMessage(verse, chapter, language, true);
    for (const field of ['myanmar', 'english', 'myanmarExplanation', 'englishExplanation']) {
      if (verse[field]) assert.ok(shared.includes(verse[field]));
    }
  }
});

test('translation resources have matching keys and interpolation placeholders', () => {
  const my = load('@/locales/my.json');
  const en = load('@/locales/en.json');
  const flatten = (value, prefix = '') => Object.entries(value).flatMap(([key, text]) =>
    typeof text === 'object' ? flatten(text, `${prefix}${key}.`) : [[`${prefix}${key}`, text]]);
  const myEntries = flatten(my);
  const enEntries = Object.fromEntries(flatten(en));
  assert.deepEqual(myEntries.map(([key]) => key).sort(), Object.keys(enEntries).sort());
  for (const [key, text] of myEntries) {
    assert.ok(text.length && enEntries[key].length);
    assert.deepEqual(text.match(/{{.*?}}/g), enEntries[key].match(/{{.*?}}/g));
  }
  const i18n = load('@/services/i18n').default;
  assert.equal(i18n.t('reader.position', { lng: 'en', position: '2', total: '40' }), 'Section 2 / 40');
});

test('settings default to Myanmar/Medium, update immediately, serialize and restore', async () => {
  const { createSettingsStore } = load('@/services/settings-store');
  const persistence = memory({ bookmarks: '["1-1"]', 'last-read': '1-2' });
  const languages = [];
  const settings = createSettingsStore(persistence, (language) => languages.push(language));
  assert.equal(settings.getSnapshot().ready, false);
  await settings.initialize();
  assert.equal(settings.getSnapshot().language, 'my');
  assert.equal(settings.getSnapshot().readingSize, 'medium');
  const first = settings.update({ language: 'en' });
  assert.equal(settings.getSnapshot().language, 'en');
  assert.equal(languages.at(-1), 'en');
  await Promise.all([first, settings.update({ readingSize: 'large' }), settings.update({ language: 'my' }), settings.update({ language: 'en' })]);
  const restored = createSettingsStore(persistence, () => {});
  await restored.initialize();
  assert.deepEqual(restored.getSnapshot(), settings.getSnapshot());
  assert.equal(restored.getSnapshot().readingSize, 'large');
  assert.equal(await persistence.getItem('bookmarks'), '["1-1"]');
  assert.equal(await persistence.getItem('last-read'), '1-2');
});

test('settings handle invalid values and read/write failures with retry', async () => {
  const { createSettingsStore } = load('@/services/settings-store');
  for (const raw of ['null', 'invalid', '{"language":"xx","readingSize":"huge"}']) {
    const settings = createSettingsStore(memory({ settings: raw }), () => {});
    await settings.initialize();
    assert.equal(settings.getSnapshot().language, 'my');
    assert.equal(settings.getSnapshot().readingSize, 'medium');
  }
  const persistence = memory({ settings: '{"language":"en","readingSize":"small"}' });
  let failRead = true;
  let failWrite = true;
  const settings = createSettingsStore({
    getItem: async (key) => { if (failRead) throw new Error('read'); return persistence.getItem(key); },
    setItem: async (key, value) => { if (failWrite) throw new Error('write'); return persistence.setItem(key, value); },
  }, () => {});
  await assert.rejects(settings.initialize());
  assert.equal(settings.getSnapshot().ready, false);
  failRead = false;
  await settings.initialize();
  assert.equal(settings.getSnapshot().language, 'en');
  await settings.update({ readingSize: 'large' });
  assert.equal(settings.getSnapshot().error, 'save');
  failWrite = false;
  await settings.save();
  assert.equal(settings.getSnapshot().error, null);
  assert.equal(JSON.parse(await persistence.getItem('settings')).readingSize, 'large');
});

test('search matches all source languages, trims whitespace, deduplicates and ranks content first', () => {
  const { searchVerses, createSearchIndex } = load('@/services/search');
  const first = data.getChapters()[0];
  assert.equal(searchVerses('   ').length, 0);
  const lower = searchVerses('learning').map((result) => result.verse.id);
  assert.deepEqual(searchVerses('  LEARNING  ').map((result) => result.verse.id), lower);
  assert.ok(lower.length);
  const titleMatches = searchVerses(first.titleEnglish);
  for (const verse of first.verses) assert.ok(titleMatches.some((result) => result.verse.id === verse.id));
  assert.equal(new Set(titleMatches.map((result) => result.verse.id)).size, titleMatches.length);
  assert.ok(searchVerses(verses[0].myanmar.slice(0, 20)).some((result) => result.verse.id === verses[0].id));
  assert.ok(searchVerses('Pali').length); // Text actually present in the English source.
  const fixture = { ...first, titleMyanmar: null, titleEnglish: 'needle', verses: [
    { ...verses[0], id: 'title-only', myanmar: null, english: 'Other', myanmarExplanation: null, englishExplanation: null },
    { ...verses[0], id: 'body-match', myanmar: null, english: 'A needle here', myanmarExplanation: null, englishExplanation: 'needle' },
  ] };
  const matches = createSearchIndex([fixture])('needle');
  assert.deepEqual(matches.map((result) => result.verse.id), ['body-match', 'title-only']);
  assert.equal(matches[0].source, 'A needle here');
});

test('search normalization preserves original offsets for diacritics, Myanmar and whitespace', () => {
  const { createSearchIndex, matchPreview } = load('@/services/search');
  const text = '  sīla   ဥာဏ်  ';
  const chapter = { ...data.getChapters()[0], titleMyanmar: null, titleEnglish: null, verses: [
    { ...verses[0], myanmar: text, english: null, myanmarExplanation: null, englishExplanation: null },
  ] };
  const search = createSearchIndex([chapter]);
  for (const query of ['si\u0304la', 'SĪLA', 'sīla ဥာဏ်', 'ဥာဏ်']) {
    const result = search(query)[0];
    assert.ok(result, query);
    const snippet = matchPreview(result);
    assert.equal(snippet.before + snippet.match + snippet.after, text);
    assert.equal(snippet.match, text.slice(result.matchStart, result.matchEnd));
  }
  assert.equal(chapter.verses[0].myanmar, text);
});

test('legacy bookmarks migrate without fabricated times and support both sort orders', async () => {
  const { bookmarkedVerses } = load('@/services/bookmarks');
  const persistence = memory({ bookmarks: '["1-3","1-1","1-3","missing"]' });
  let time = 100;
  const store = createReadingStore(persistence, () => time++);
  await store.initialize();
  assert.deepEqual(store.getSnapshot().bookmarks, ['1-3', '1-1']);
  assert.deepEqual(store.getSnapshot().bookmarkTimes, { '1-3': null, '1-1': null });
  // Merely reading legacy data does not rewrite it.
  assert.equal(await persistence.getItem('bookmarks'), '["1-3","1-1","1-3","missing"]');
  await store.toggleBookmark('1-2');
  await store.toggleBookmark('1-4');
  const state = store.getSnapshot();
  assert.deepEqual(bookmarkedVerses(state.bookmarks, state.bookmarkTimes, 'recent').map((verse) => verse.id), ['1-4', '1-2', '1-1', '1-3']);
  assert.deepEqual(bookmarkedVerses(state.bookmarks, state.bookmarkTimes, 'book').map((verse) => verse.id), ['1-1', '1-2', '1-3', '1-4']);
  const stored = JSON.parse(await persistence.getItem('bookmarks'));
  assert.equal(stored.version, 2);
  assert.equal(stored.items.find((entry) => entry.id === '1-3').addedAt, null);
  const restored = createReadingStore(persistence);
  await restored.initialize();
  assert.deepEqual(restored.getSnapshot(), state);
  await Promise.all([restored.removeBookmark('1-2'), restored.removeBookmark('1-2')]);
  assert.ok(!restored.getSnapshot().bookmarks.includes('1-2'));
});

test('bookmark removal is visible before disk completion and rolls back on failure', async () => {
  let rejectWrite;
  const store = createReadingStore({
    getItem: async (key) => key === 'bookmarks' ? '["1-1"]' : null,
    setItem: () => new Promise((resolve, reject) => { rejectWrite = reject; }),
  });
  await store.initialize();
  const removal = store.removeBookmark('1-1');
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(store.getSnapshot().bookmarks, []);
  rejectWrite(new Error('disk error'));
  await assert.rejects(removal);
  assert.deepEqual(store.getSnapshot().bookmarks, ['1-1']);
  assert.equal(store.getSnapshot().bookmarkTimes['1-1'], null);
});

test('local reminder permissions, reconciliation, localization, failures and revocation', async () => {
  const persistence = memory();
  const settings = load('@/services/settings-store').createSettingsStore(persistence, () => {});
  await settings.initialize();
  assert.deepEqual(settings.getSnapshot().reminder, { enabled: false, hour: 8, minute: 0 });
  let allowed = false, prompts = 0, schedules = 0, fail = false;
  let pending = [{ identifier: 'other', content: {} }];
  const sdk = {
    AndroidImportance: { DEFAULT: 3, NONE: 0 },
    SchedulableTriggerInputTypes: { DAILY: 'daily' },
    setNotificationChannelAsync: async () => ({ importance: 3 }),
    getPermissionsAsync: async () => ({ granted: allowed, canAskAgain: true }),
    requestPermissionsAsync: async () => { prompts++; return { granted: allowed, canAskAgain: false }; },
    getAllScheduledNotificationsAsync: async () => pending,
    cancelScheduledNotificationAsync: async id => { pending = pending.filter(x => x.identifier !== id); },
    scheduleNotificationAsync: async request => {
      if (fail) throw Error('unavailable');
      schedules++;
      pending.push(request);
    },
  };
  const source = ts.transpileModule(readFileSync(path.join(__dirname, '../src/services/notifications.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const mocks = { 'expo-notifications': sdk, 'react-native': { Platform: { OS: 'android', Version: 34 } },
    '@/services/settings-store': { settingsStore: settings } };
  const api = {};
  vm.runInThisContext('(function(require,exports){' + source + '\n})')(name => mocks[name] ?? load(name), api);
  await api.syncReminder();
  assert.equal(prompts, 0);
  await api.syncReminder({ enabled: true });
  assert.equal(api.reminderStatus.snapshot(), 'blocked');
  assert.equal(settings.getSnapshot().reminder.enabled, false);
  allowed = true;
  await Promise.all([api.syncReminder({ enabled: true }), api.syncReminder()]);
  assert.equal(schedules, 1);
  assert.equal(pending[1].content.title, 'ယနေ့အတွက် နီတိ');
  await settings.update({ language: 'en' });
  await api.syncReminder();
  assert.equal(pending[1].content.title, 'Daily Wisdom');
  await api.syncReminder({ hour: 0, minute: 15 });
  assert.equal(pending[1].trigger.hour, 0);
  const restored = load('@/services/settings-store').createSettingsStore(persistence, () => {});
  await restored.initialize();
  assert.deepEqual(restored.getSnapshot().reminder, { enabled: true, hour: 0, minute: 15 });
  allowed = false;
  await api.syncReminder();
  assert.equal(prompts, 1);
  assert.equal(pending.length, 1);
  allowed = true;
  fail = true;
  await api.syncReminder({ enabled: true });
  assert.equal(api.reminderStatus.snapshot(), 'error');
  fail = false;
  await api.retryReminder();
  assert.equal(pending.length, 2);
  await api.syncReminder({ enabled: false });
  assert.deepEqual(pending.map(x => x.identifier), ['other']);
});

export interface Verse {
  readonly id: string;
  readonly number: number;
  readonly myanmar: string | null;
  readonly english: string | null;
  readonly myanmarExplanation: string | null;
  readonly englishExplanation: string | null;
}

export interface Chapter {
  readonly id: number;
  readonly titleMyanmar: string | null;
  readonly titleEnglish?: string | null;
  readonly verses: readonly Verse[];
}

export interface OtherResources {
  readonly app_name: string;
  readonly action_settings: string;
  readonly hello_world: string;
  readonly drawer_open: string;
  readonly drawer_close: string;
  readonly mm_number: readonly string[];
  readonly lang_mm: string;
  readonly lang_en: string;
  readonly shinchat: string;
  readonly nav_drawer_items: readonly string[];
  readonly nav_drawer_icons: readonly string[];
  readonly home_mm: string;
  readonly home_en: string;
  readonly about_mm: string;
  readonly about_en: string;
  readonly owner: string;
  readonly feedback: string;
  readonly desc_list_item_icon: string;
}

export interface LokanitiContent {
  readonly formatVersion: number;
  readonly encodingStatus: string;
  readonly chapters: readonly Chapter[];
  readonly otherResources: OtherResources;
}

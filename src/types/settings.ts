export type Language = 'my' | 'en';
export type ReadingSize = 'small' | 'medium' | 'large';
export type Reminder = { enabled: boolean; hour: number; minute: number };
export type Preferences = { reminder: Reminder; language: Language; readingSize: ReadingSize };

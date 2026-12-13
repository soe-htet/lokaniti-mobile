export interface ThemeColors {
  background: string;
  surface: string;
  text: string;
  accent: string;
  gold: string;
}

// A future dark palette can implement the same semantic tokens.
export const lightColors: ThemeColors = {
  background: '#FAF7EF',
  surface: '#EAE6D5',
  text: '#343B2C',
  accent: '#8C9476',
  gold: '#B49A64',
};

export const theme = {
  colors: lightColors,
  spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 },
  radius: { sm: 12, md: 20 },
  typography: {
    fontFamily: 'NotoSansMyanmar',
    title: { fontSize: 28, lineHeight: 48 },
    heading: { fontSize: 20, lineHeight: 36 },
    body: { fontSize: 16, lineHeight: 30 },
    label: { fontSize: 10, lineHeight: 22 },
  },
} as const;

import type { ComponentProps } from 'react';
import { AppText } from '@/components/app-text';
import { useSettings } from '@/hooks/use-settings';

export function ReadingText({ style, baseSize = 16, baseLineHeight = 30, ...props }: ComponentProps<typeof AppText> & { baseSize?: number; baseLineHeight?: number }) {
  const { readingSize } = useSettings();
  const scale = { small: 0.85, medium: 1, large: 1.2 }[readingSize];
  return <AppText {...props} style={[style, { fontSize: baseSize * scale, lineHeight: baseLineHeight * scale }]} />;
}

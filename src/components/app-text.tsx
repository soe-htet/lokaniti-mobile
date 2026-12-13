import { Text, type TextProps } from 'react-native';
import { theme } from '@/constants/theme';

type Props = TextProps & { variant?: 'title' | 'heading' | 'body' | 'label' };

export function AppText({ variant = 'body', style, ...props }: Props) {
  return <Text {...props} style={[
    { color: theme.colors.text, fontFamily: theme.typography.fontFamily },
    theme.typography[variant],
    style,
  ]} />;
}

import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { AppText } from '@/components/app-text';
import { theme } from '@/constants/theme';

type Props = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  showLabel?: boolean;
  disabled?: boolean;
  selected?: boolean;
};

export function ActionButton({ icon, label, onPress, showLabel, disabled, selected }: Props) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}>
      <Ionicons name={icon} size={22} color={theme.colors.text} />
      {showLabel && <AppText style={styles.label}>{label}</AppText>}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  button: { minWidth: 48, minHeight: 48, padding: theme.spacing.sm, borderRadius: theme.radius.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm },
  label: { flexShrink: 1 },
});

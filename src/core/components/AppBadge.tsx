import React from 'react';
import { View, Text, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { tokens } from '../theme';

export type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

export interface AppBadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: StyleProp<ViewStyle>;
  icon?: React.ReactNode;
}

const { colors, spacing, radii, typography } = tokens;

export const AppBadge: React.FC<AppBadgeProps> = ({
  label,
  variant = 'neutral',
  style,
  icon,
}) => {
  const getColors = () => {
    switch (variant) {
      case 'success':
        return { bg: colors.successBg, text: colors.success };
      case 'danger':
        return { bg: colors.dangerBg, text: colors.danger };
      case 'warning':
        return { bg: colors.warningBg, text: colors.warning };
      case 'info':
        return { bg: colors.infoBg, text: colors.info };
      case 'neutral':
      default:
        return { bg: colors.surfaceElevated, text: colors.textMuted };
    }
  };

  const currentTheme = getColors();

  return (
    <View style={[styles.badge, { backgroundColor: currentTheme.bg }, style]}>
      {icon && <View style={styles.icon}>{icon}</View>}
      <Text style={[styles.label, { color: currentTheme.text }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
  },
  icon: {
    marginRight: spacing.xs,
  },
  label: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
});

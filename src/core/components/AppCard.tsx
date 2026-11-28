import React from 'react';
import { View, Text, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { tokens } from '../theme';

export interface AppCardProps {
  title?: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  noPadding?: boolean;
}

const { colors, spacing, radii, typography, elevation } = tokens;

export const AppCard: React.FC<AppCardProps> = ({
  title,
  subtitle,
  rightAction,
  children,
  style,
  contentStyle,
  noPadding = false,
}) => {
  const hasHeader = Boolean(title || subtitle || rightAction);

  return (
    <View style={[styles.card, style]}>
      {hasHeader && (
        <View style={styles.header}>
          <View style={styles.headerTextContainer}>
            {title && <Text style={styles.title}>{title}</Text>}
            {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
          </View>
          {rightAction && <View style={styles.actionContainer}>{rightAction}</View>}
        </View>
      )}
      <View style={[!noPadding && styles.body, contentStyle]}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    marginBottom: spacing.lg,
    overflow: 'hidden',
    ...elevation.flat,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textMain,
  },
  subtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  actionContainer: {
    marginLeft: spacing.sm,
  },
  body: {
    padding: spacing.lg,
  },
});

import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  StyleProp,
} from 'react-native';
import { tokens } from '../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  fullWidth?: boolean;
}

const { colors, spacing, radii, typography } = tokens;

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  iconRight,
  style,
  textStyle,
  fullWidth = false,
}) => {
  const getContainerStyle = (): ViewStyle => {
    const base: Record<string, any> = { ...styles.base };

    if (fullWidth) {
      base.alignSelf = 'stretch';
    }

    switch (size) {
      case 'sm':
        base.paddingVertical = spacing.sm;
        base.paddingHorizontal = spacing.md;
        base.borderRadius = radii.sm;
        base.minHeight = 40;
        break;
      case 'lg':
        base.paddingVertical = spacing.lg;
        base.paddingHorizontal = spacing.xxl;
        base.borderRadius = radii.md;
        base.minHeight = 50;
        break;
      case 'md':
      default:
        base.paddingVertical = spacing.md;
        base.paddingHorizontal = spacing.lg;
        base.borderRadius = radii.sm;
        base.minHeight = 44;
        break;
    }

    switch (variant) {
      case 'secondary':
        base.backgroundColor = colors.surfaceElevated;
        base.borderWidth = 1;
        base.borderColor = colors.border;
        break;
      case 'outline':
        base.backgroundColor = 'transparent';
        base.borderWidth = 1.5;
        base.borderColor = colors.brand;
        break;
      case 'danger':
        base.backgroundColor = colors.danger;
        break;
      case 'ghost':
        base.backgroundColor = 'transparent';
        break;
      case 'primary':
      default:
        base.backgroundColor = colors.brand;
        break;
    }

    if (disabled || loading) {
      base.opacity = 0.6;
    }

    return base;
  };

  const getTextStyle = (): TextStyle => {
    const base: Record<string, any> = { ...styles.textBase };

    switch (size) {
      case 'sm':
        base.fontSize = typography.sizes.xs;
        break;
      case 'lg':
        base.fontSize = typography.sizes.md;
        break;
      case 'md':
      default:
        base.fontSize = typography.sizes.sm;
        break;
    }

    switch (variant) {
      case 'secondary':
        base.color = colors.textMain;
        break;
      case 'outline':
        base.color = colors.brand;
        break;
      case 'ghost':
        base.color = colors.brand;
        break;
      case 'danger':
      case 'primary':
      default:
        base.color = colors.white;
        break;
    }

    return base;
  };

  const spinnerColor =
    variant === 'primary' || variant === 'danger'
      ? colors.white
      : colors.brand;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[getContainerStyle(), style]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <>
          {icon && <>{icon}</>}
          <Text
            style={[
              getTextStyle(),
              icon ? { marginLeft: spacing.sm } : undefined,
              iconRight ? { marginRight: spacing.sm } : undefined,
              textStyle,
            ]}
          >
            {title}
          </Text>
          {iconRight && <>{iconRight}</>}
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  textBase: {
    fontWeight: typography.weights.bold,
    textAlign: 'center',
  },
});

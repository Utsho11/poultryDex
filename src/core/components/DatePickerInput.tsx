import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, StyleProp, ViewStyle } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar } from 'lucide-react-native';
import { tokens, colors, common } from '../theme';

export interface DatePickerInputProps {
  label?: string;
  value: string; // YYYY-MM-DD (API format)
  onChange: (dateStr: string) => void;
  style?: StyleProp<ViewStyle>;
}

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return 'Select Date';
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (isoMatch) {
    return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
  }
  const ddmmyyyyMatch = /^(\d{2})-(\d{2})-(\d{4})$/.exec(dateStr.trim());
  if (ddmmyyyyMatch) {
    return dateStr.trim();
  }
  return dateStr;
}

export const DatePickerInput: React.FC<DatePickerInputProps> = ({
  label,
  value,
  onChange,
  style,
}) => {
  const [showPicker, setShowPicker] = useState(false);

  const getDateObject = (dateStr: string): Date => {
    if (!dateStr) return new Date();
    const trimmed = dateStr.trim();
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
    if (isoMatch) {
      return new Date(
        parseInt(isoMatch[1], 10),
        parseInt(isoMatch[2], 10) - 1,
        parseInt(isoMatch[3], 10)
      );
    }
    const dmyMatch = /^(\d{2})-(\d{2})-(\d{4})$/.exec(trimmed);
    if (dmyMatch) {
      return new Date(
        parseInt(dmyMatch[3], 10),
        parseInt(dmyMatch[2], 10) - 1,
        parseInt(dmyMatch[1], 10)
      );
    }
    const parsed = new Date(trimmed);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  };

  const currentDate = getDateObject(value);

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
      if (event?.type === 'set' && selectedDate) {
        const yyyy = selectedDate.getFullYear();
        const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
        const dd = String(selectedDate.getDate()).padStart(2, '0');
        const formatted = `${yyyy}-${mm}-${dd}`;
        onChange(formatted);
      }
    } else {
      if (selectedDate) {
        const yyyy = selectedDate.getFullYear();
        const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
        const dd = String(selectedDate.getDate()).padStart(2, '0');
        const formatted = `${yyyy}-${mm}-${dd}`;
        onChange(formatted);
      }
    }
  };

  return (
    <View style={style}>
      {label && <Text style={common.label}>{label}</Text>}
      <TouchableOpacity
        style={s.button}
        onPress={() => setShowPicker(true)}
        activeOpacity={0.7}
      >
        <View style={s.dateRow}>
          <Calendar size={16} color={colors.textMuted} />
          <Text style={s.dateText}>{formatDisplayDate(value)}</Text>
        </View>
        <Text style={s.changeBtnText}>Change</Text>
      </TouchableOpacity>

      {showPicker && (
        <DateTimePicker
          value={currentDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          {...(Platform.OS === 'ios' ? { locale: 'en-GB' } : {})}
          onChange={handleDateChange}
        />
      )}
    </View>
  );
};

const s = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: tokens.radii.sm,
    paddingHorizontal: tokens.spacing.md,
    minHeight: 46,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.sm,
  },
  dateText: {
    color: colors.textMain,
    fontSize: tokens.typography.sizes.sm,
    fontWeight: tokens.typography.weights.bold,
    fontVariant: tokens.typography.tabularNums,
  },
  changeBtnText: {
    color: colors.brand,
    fontSize: tokens.typography.sizes.xs,
    fontWeight: tokens.typography.weights.bold,
  },
});

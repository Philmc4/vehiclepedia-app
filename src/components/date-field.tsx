import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable } from 'react-native';

import { formatDate } from '@/lib/format';
import { useIsDark, useTheme } from '@/lib/theme';

import { pressable, Txt } from './ui';

const toIso = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');

/** Midday, so no time zone can move it to another day. */
const toDate = (iso: string | null) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00`) : new Date());

/** Picks a future date with the phone's own control. Dates are "2027-01-31". */
export function DateField({ value, onChange }: { value: string | null; onChange: (value: string) => void }) {
  const theme = useTheme();
  const isDark = useIsDark();
  const picker = {
    value: toDate(value),
    minimumDate: new Date(),
    onValueChange: (_event: unknown, date: Date) => onChange(toIso(date)),
  };

  // iOS shows its picker straight away once there is a date to show.
  if (Platform.OS === 'ios' && value) {
    return (
      <DateTimePicker
        {...picker}
        mode="date"
        display="compact"
        locale="en-GB"
        themeVariant={isDark ? 'dark' : 'light'}
      />
    );
  }

  return (
    <Pressable
      {...pressable(theme)}
      accessibilityRole="button"
      hitSlop={12}
      onPress={() => {
        if (Platform.OS === 'android') DateTimePickerAndroid.open({ ...picker, mode: 'date' });
        else onChange(toIso(new Date()));
      }}>
      <Txt variant="strong">{value ? formatDate(value) : 'Choose date'}</Txt>
    </Pressable>
  );
}

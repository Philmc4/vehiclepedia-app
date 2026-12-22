import { StyleSheet, View } from 'react-native';

import { daysUntil, formatDate, relativeDays } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import type { Tone } from '@/lib/vehicle';

import { toneStyle, Txt } from './ui';

const SOON_DAYS = 28;

/** A tile for something that runs out: MOT, tax or insurance. */
export function Due({
  label,
  status,
  tone,
  date,
}: {
  label: string;
  status: string;
  tone: Tone;
  date?: string | null;
}) {
  const theme = useTheme();
  const days = daysUntil(date);
  const soon = tone === 'good' && days !== null && days <= SOON_DAYS;
  const { color, soft } = toneStyle(soon ? 'warn' : tone);

  return (
    <View style={[styles.tile, { backgroundColor: theme[soft] }]}>
      <Txt variant="small" color="muted">
        {label}
      </Txt>
      <Txt variant="title" color={color}>
        {status}
      </Txt>
      <Txt variant="small">{date ? formatDate(date) : 'No date held'}</Txt>
      {days !== null && Math.abs(days) <= 365 && (
        <Txt variant="small" color="muted">
          {relativeDays(days)}
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, borderRadius: 16, borderCurve: 'continuous', padding: 14, gap: 2 },
});

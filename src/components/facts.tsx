import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/lib/theme';

import { Card, Txt } from './ui';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Txt variant="title" accessibilityRole="header">
        {title}
      </Txt>
      {children}
    </View>
  );
}

export type Fact = [label: string, value: string | number | null | undefined | false];

/** Label and value pairs. Anything without a value is left out. */
export function Facts({ facts }: { facts: Fact[] }) {
  const theme = useTheme();
  const known = facts.filter(
    ([, value]) => value !== null && value !== undefined && value !== '' && value !== false,
  );
  if (!known.length) return null;
  return (
    <Card style={styles.list}>
      {known.map(([label, value], index) => (
        <View
          key={label}
          style={[styles.row, index > 0 && [styles.divided, { borderTopColor: theme.border }]]}>
          <Txt color="muted">{label}</Txt>
          <Txt variant="strong" style={styles.value} selectable>
            {value}
          </Txt>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  list: { paddingVertical: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 48,
    paddingVertical: 10,
  },
  divided: { borderTopWidth: StyleSheet.hairlineWidth },
  value: { flex: 1, textAlign: 'right' },
});

import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { formatNumber } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import type { MileagePoint } from '@/lib/vehicle';

import { Txt } from './ui';

const HEIGHT = 150;
const INSET = 8;

const unitLabel = (unit: string) => (unit === 'KM' ? 'km' : 'miles');

/** Odometer readings by year. */
export function MileageChart({ points }: { points: MileagePoint[] }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const first = points[0];
  const last = points[points.length - 1];

  const highest = Math.max(...points.map(({ mileage }) => mileage));
  const years = Math.max(1, last.year - first.year);
  const x = (year: number) => INSET + ((year - first.year) / years) * (width - INSET * 2);
  const y = (mileage: number) => HEIGHT - INSET - (mileage / highest) * (HEIGHT - INSET * 2);

  const line = points.map(({ year, mileage }, i) => `${i ? 'L' : 'M'}${x(year)} ${y(mileage)}`).join('');
  const bottom = HEIGHT - INSET;

  return (
    <View
      accessible
      accessibilityLabel={points
        .map(({ year, mileage, unit }) => `${year}: ${formatNumber(mileage)} ${unitLabel(unit)}`)
        .join(', ')}
      style={styles.chart}>
      <View>
        <Txt variant="display">
          {formatNumber(last.mileage)} <Txt color="muted">{unitLabel(last.unit)}</Txt>
        </Txt>
        <Txt variant="small" color="muted">
          At the {last.year} MOT
        </Txt>
      </View>
      {points.length > 1 && (
        <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {width > 0 && (
            <Svg width={width} height={HEIGHT}>
              <Line x1={0} x2={width} y1={bottom} y2={bottom} stroke={theme.border} strokeWidth={1} />
              <Path
                d={`${line}L${x(last.year)} ${bottom}L${x(first.year)} ${bottom}Z`}
                fill={theme.text}
                fillOpacity={0.08}
              />
              <Path
                d={line}
                fill="none"
                stroke={theme.text}
                strokeWidth={3}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {points.map(({ year, mileage }) => (
                <Circle
                  key={year}
                  cx={x(year)}
                  cy={y(mileage)}
                  r={4.5}
                  fill={theme.surface}
                  stroke={theme.text}
                  strokeWidth={2.5}
                />
              ))}
            </Svg>
          )}
          <View style={styles.years}>
            <Txt variant="small" color="muted">
              {first.year}
            </Txt>
            <Txt variant="small" color="muted">
              {last.year}
            </Txt>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { gap: 12 },
  years: { flexDirection: 'row', justifyContent: 'space-between' },
});

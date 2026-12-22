import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Switch as SystemSwitch } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useIsDark, useTheme } from '@/lib/theme';

const WIDTH = 56;
const HEIGHT = 31;
const KNOB = 27;
const TRAVEL = WIDTH - KNOB - 4;

type Props = { value: boolean; onValueChange: (value: boolean) => void; accessibilityLabel: string };

/** The classic iPhone switch: a round white knob on a blue track. */
function IosSwitch({ value, onValueChange, accessibilityLabel }: Props) {
  const theme = useTheme();
  const isDark = useIsDark();
  const on = useSharedValue(value ? 1 : 0);
  const off = isDark ? '#39393D' : '#E9E9EB';

  useEffect(() => {
    on.value = withTiming(value ? 1 : 0, { duration: 220 });
  }, [value, on]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.value, [0, 1], [off, theme.primary]),
  }));
  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: withSpring(on.value * TRAVEL, { damping: 18, stiffness: 260 }) }],
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value }}
      hitSlop={8}
      onPress={() => {
        Haptics.selectionAsync();
        onValueChange(!value);
      }}>
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.knob, knob]} />
      </Animated.View>
    </Pressable>
  );
}

/** iPhone gets the classic switch; Android keeps its own, in blue. */
export function Toggle(props: Props) {
  const theme = useTheme();
  if (Platform.OS === 'ios') return <IosSwitch {...props} />;
  return (
    <SystemSwitch
      {...props}
      trackColor={{ true: `${theme.primary}66`, false: theme.sunken }}
      thumbColor={props.value ? theme.primary : '#F2F4F7'}
    />
  );
}

const styles = StyleSheet.create({
  track: { width: WIDTH, height: HEIGHT, borderRadius: HEIGHT / 2, padding: 2 },
  knob: {
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: '#FFFFFF',
    boxShadow: '0 3px 8px rgba(0,0,0,0.15), 0 1px 1px rgba(0,0,0,0.16)',
  },
});

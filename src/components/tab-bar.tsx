import { BlurView } from 'expo-blur';
import { GlassView } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { FONT, useIsDark, useTheme } from '@/lib/theme';

import { HAS_GLASS, Txt } from './ui';

const HEIGHT = 64;
const PADDING = 5;

type Symbol = SymbolViewProps['name'];
export const TABS: Record<string, { label: string; icon: Symbol; active: Symbol }> = {
  '(search)': {
    label: 'Search',
    icon: { ios: 'magnifyingglass', android: 'search', web: 'search' },
    active: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  },
  garage: {
    label: 'Garage',
    icon: { ios: 'car', android: 'garage', web: 'garage' },
    active: { ios: 'car.fill', android: 'garage', web: 'garage' },
  },
  searches: {
    label: 'Recents',
    icon: { ios: 'clock', android: 'history', web: 'history' },
    active: { ios: 'clock.fill', android: 'history', web: 'history' },
  },
  fuel: {
    label: 'Fuel',
    icon: { ios: 'fuelpump', android: 'local_gas_station', web: 'local_gas_station' },
    active: { ios: 'fuelpump.fill', android: 'local_gas_station', web: 'local_gas_station' },
  },
};

/** Space for list content to scroll clear of the tab bar. */
export function useTabBarSpace() {
  // Android's bar sits below the screen; the iPhone bar floats over it, and
  // iOS scroll views add the bottom safe area themselves.
  return Platform.OS === 'android' ? 24 : HEIGHT + 28;
}

/**
 * Liquid Glass on iOS 26. Older iPhones get a blur with the same tint, rim and
 * light, so it still reads as glass over a white screen.
 */
function Glass({ dark }: { dark: boolean }) {
  if (HAS_GLASS) {
    return (
      <GlassView
        style={StyleSheet.absoluteFill}
        // Clear glass: the most see-through Liquid Glass, as Apple uses over photos.
        glassEffectStyle="clear"
        colorScheme={dark ? 'dark' : 'light'}
      />
    );
  }
  return (
    <>
      <BlurView
        style={StyleSheet.absoluteFill}
        intensity={dark ? 40 : 36}
        tint={dark ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight'}
      />
      {/* A faint cool tint, so the edge of the glass reads against white. */}
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: dark ? 'rgba(30,42,62,0.12)' : 'rgba(226,234,250,0.1)' },
        ]}
      />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="light" x1="0" y1="0" x2="0.35" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={dark ? 0.12 : 0.5} />
            <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={dark ? 0.03 : 0.15} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#light)" />
      </Svg>
    </>
  );
}

/**
 * The iPhone's floating glass bar. The selected tab's icon sits white in a
 * blue circle, with its name in blue below.
 */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const theme = useTheme();
  const isDark = useIsDark();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.wrap,
        {
          bottom: Math.max(insets.bottom - 8, 14),
          boxShadow: isDark
            ? '0 12px 32px rgba(0,0,0,0.55)'
            : '0 10px 28px rgba(29,41,61,0.12), 0 1px 4px rgba(29,41,61,0.05)',
        },
      ]}>
      <View
        accessibilityRole="tablist"
        style={[
          styles.bar,
          {
            borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.7)',
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.12)'
              : 'inset 0 1px 1px rgba(255,255,255,1), inset 0 -1px 1px rgba(29,41,61,0.06)',
          },
        ]}>
        <Glass dark={isDark} />
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          if (!tab) return null;
          const selected = index === state.index;
          const muted = isDark ? '#AEB8C8' : '#5B6779';

          const press = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            Haptics.selectionAsync();
            if (!selected && !event.defaultPrevented) navigateToTab(route.key);
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={tab.label}
              onPress={press}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={styles.item}>
              <View style={styles.iconSlot}>
                {selected && (
                  <Animated.View
                    entering={ZoomIn.springify().damping(16).stiffness(260)}
                    style={[
                      styles.circle,
                      {
                        backgroundColor: theme.primary,
                        boxShadow: `0 4px 10px ${isDark ? 'rgba(61,107,242,0.5)' : 'rgba(36,83,224,0.35)'}`,
                      },
                    ]}
                  />
                )}
                <SymbolView
                  name={selected ? tab.active : tab.icon}
                  size={selected ? 19 : 24}
                  tintColor={selected ? '#FFFFFF' : muted}
                  weight={selected ? 'semibold' : 'regular'}
                  style={selected ? styles.iconSmall : styles.icon}
                />
              </View>
              <Txt
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
                style={[
                  styles.label,
                  { color: selected ? theme.primary : muted, fontFamily: selected ? FONT.bold : FONT.medium },
                ]}>
                {tab.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 18, right: 18, borderRadius: HEIGHT / 2 },
  bar: {
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: PADDING,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1 },
  iconSlot: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  circle: { position: 'absolute', width: 34, height: 34, borderRadius: 17 },
  icon: { width: 24, height: 24 },
  iconSmall: { width: 19, height: 19 },
  label: { fontSize: 11.5, lineHeight: 15 },
});

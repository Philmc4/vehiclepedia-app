import { Tabs } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';

import { TabBar } from '@/components/tab-bar';
import { FONT, useTheme } from '@/lib/theme';

/** iPhone: a floating glass bar of our own. Screens run underneath it. */
function GlassTabs() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="(search)" options={{ title: 'Search' }} />
      <Tabs.Screen name="garage" options={{ title: 'Garage' }} />
      <Tabs.Screen name="searches" options={{ title: 'Recents' }} />
      <Tabs.Screen name="fuel" options={{ title: 'Fuel' }} />
    </Tabs>
  );
}

/**
 * Android: the system's Material bar, labelled. The selected tab's name turns
 * blue and its icon sits white on a blue pill.
 */
function MaterialTabs() {
  const theme = useTheme();
  return (
    <NativeTabs
      iconColor={{ default: theme.muted, selected: '#FFFFFF' }}
      labelStyle={{
        default: { color: theme.muted, fontFamily: FONT.medium },
        selected: { color: theme.primary, fontFamily: FONT.bold },
      }}
      backgroundColor={theme.surface}
      rippleColor={theme.sunken}
      indicatorColor={theme.primary}
      labelVisibilityMode="labeled">
      <NativeTabs.Trigger name="(search)">
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="search" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="garage">
        <NativeTabs.Trigger.Label>Garage</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="garage" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="searches">
        <NativeTabs.Trigger.Label>Recents</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="history" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="fuel">
        <NativeTabs.Trigger.Label>Fuel</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="local_gas_station" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

export default function TabsLayout() {
  return Platform.OS === 'ios' ? <GlassTabs /> : <MaterialTabs />;
}

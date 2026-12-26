import { router, Stack } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';

import { FONT, useTheme } from '@/lib/theme';

import { HAS_GLASS, Icon } from './ui';

const openAccount = () => router.push('/account');

function AccountButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Account and settings"
      hitSlop={8}
      onPress={openAccount}
      style={styles.button}>
      <Icon name="person" size={26} />
    </Pressable>
  );
}

/**
 * The buttons on the right of a screen's header: share (on reports) and account.
 * iOS gets native bar buttons, which iOS 26 draws as one Liquid Glass capsule,
 * like the back button beside them. Android keeps plain icon buttons.
 */
export function HeaderActions({ onShare, sharing = false }: { onShare?: () => void; sharing?: boolean }) {
  const theme = useTheme();
  if (Platform.OS === 'ios') {
    return (
      <Stack.Toolbar placement="right">
        {onShare && (
          <Stack.Toolbar.Button
            icon="square.and.arrow.up"
            accessibilityLabel="Share PDF report"
            hidden={sharing}
            onPress={onShare}
          />
        )}
        {onShare && (
          <Stack.Toolbar.View hidden={!sharing}>
            <View accessible accessibilityLabel="Preparing PDF report" style={styles.button}>
              <ActivityIndicator color={theme.text} />
            </View>
          </Stack.Toolbar.View>
        )}
        <Stack.Toolbar.Button
          icon="person.crop.circle"
          accessibilityLabel="Account and settings"
          onPress={openAccount}
        />
      </Stack.Toolbar>
    );
  }
  return (
    <Stack.Screen
      options={{
        headerRight: () => (
          <View style={styles.row}>
            {onShare && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share PDF report"
                hitSlop={8}
                disabled={sharing}
                onPress={onShare}
                style={styles.button}>
                {sharing ? <ActivityIndicator color={theme.text} /> : <Icon name="share" />}
              </Pressable>
            )}
            <AccountButton />
          </View>
        ),
      }}
    />
  );
}

/** The native header each tab has, its title small and centred on iOS. Reports open in it too. */
export function TabStack({
  title,
  largeTitle = false,
  showHeader = true,
}: {
  title: string;
  largeTitle?: boolean;
  showHeader?: boolean;
}) {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerTransparent: HAS_GLASS,
        headerStyle: HAS_GLASS ? undefined : { backgroundColor: theme.background },
        headerTitleStyle: { fontFamily: FONT.semibold, color: theme.text },
        headerLargeTitleEnabled: largeTitle && Platform.OS === 'ios',
        headerLargeTitleStyle: { fontFamily: FONT.bold, color: theme.text },
        headerLargeTitleShadowVisible: false,
      }}>
      <Stack.Screen name="index" options={{ title, headerShown: showHeader }} />
      {/* One report per registration, so returning from payment doesn't stack a second. */}
      <Stack.Screen
        name="vehicle/[reg]"
        options={{ title: '', headerLargeTitleEnabled: false, headerBackButtonDisplayMode: 'minimal' }}
        dangerouslySingular={(_name, params) => String(params.reg)}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  button: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 8 },
});

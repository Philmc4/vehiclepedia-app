import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';

import { HAS_GLASS, Icon } from '@/components/ui';
import { restoreAppearance } from '@/lib/appearance';
import { SessionProvider } from '@/lib/session';
import { FONT, useIsDark, useTheme } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

/** Gives a report opened from a link the search screen to go back to. */
export const unstable_settings = { anchor: '(tabs)' };

/** Opens the garage when a reminder notification is tapped. */
function useNotificationTaps(ready: boolean) {
  useEffect(() => {
    if (!ready || Platform.OS === 'web') return;
    const open = (response: Notifications.NotificationResponse | null) => {
      if (response?.notification.request.content.data?.url !== '/garage') return;
      Notifications.clearLastNotificationResponse();
      router.navigate('/garage');
    };
    open(Notifications.getLastNotificationResponse());
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [ready]);
}

function CloseButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={8}
      onPress={() => router.back()}
      style={styles.close}>
      <Icon name="close" size={20} />
    </Pressable>
  );
}

/** Android gives these screens a back arrow. iOS shows them as sheets, without one. */
const sheet = {
  presentation: 'modal',
  headerRight: Platform.OS === 'ios' ? () => <CloseButton /> : undefined,
} as const;

export default function RootLayout() {
  const theme = useTheme();
  const isDark = useIsDark();
  const [fontsLoaded, fontError] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });
  const [restored, setRestored] = useState(false);
  const ready = restored && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    restoreAppearance().then(() => setRestored(true));
  }, []);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  useNotificationTaps(ready);

  if (!ready) return null;

  const base = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: theme.background,
      card: theme.background,
      text: theme.text,
      primary: theme.text,
      border: theme.border,
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <SessionProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            title: '',
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
            // Lets the content run under the glass buttons.
            headerTransparent: HAS_GLASS,
            headerTitleStyle: { fontFamily: FONT.semibold },
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="account" options={sheet} />
          <Stack.Screen name="sign-in" options={sheet} />
          <Stack.Screen name="reminders/[id]" options={sheet} />
        </Stack>
      </SessionProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  close: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});

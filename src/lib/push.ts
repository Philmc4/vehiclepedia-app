import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { api } from './api';

const KEY = 'push_token';

export type PushResult = 'on' | 'denied' | 'unavailable';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Lets the server send garage reminders to this phone. With `ask` it shows the
 * system permission prompt if the person hasn't answered it before.
 */
export async function enablePush({ ask }: { ask: boolean }): Promise<PushResult> {
  if (Platform.OS === 'web' || !Device.isDevice) return 'unavailable';
  try {
    if (Platform.OS === 'android') {
      // Android won't show the permission prompt until a channel exists.
      await Notifications.setNotificationChannelAsync('reminders', {
        name: 'Garage reminders',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    let { granted, canAskAgain } = await Notifications.getPermissionsAsync();
    if (!granted && ask && canAskAgain) {
      ({ granted } = await Notifications.requestPermissionsAsync());
    }
    if (!granted) return 'denied';

    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.addPushToken(token);
    await AsyncStorage.setItem(KEY, token);
    return 'on';
  } catch (error) {
    console.warn('Could not turn on notifications:', error);
    return 'unavailable';
  }
}

/** Stops this phone receiving the signed-in account's reminders. */
export async function disablePush() {
  try {
    const token = await AsyncStorage.getItem(KEY);
    if (!token) return;
    await api.removePushToken(token);
    await AsyncStorage.removeItem(KEY);
  } catch (error) {
    console.warn('Could not turn off notifications:', error);
  }
}

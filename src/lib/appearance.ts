import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Appearance } from 'react-native';

const KEY = 'appearance';

export const APPEARANCES = ['system', 'light', 'dark'] as const;
export type AppearanceSetting = (typeof APPEARANCES)[number];

const apply = (setting: AppearanceSetting) =>
  // Not available on web, which always follows the browser.
  Appearance.setColorScheme?.(setting === 'system' ? 'unspecified' : setting);

async function read(): Promise<AppearanceSetting> {
  const saved = await AsyncStorage.getItem(KEY);
  return APPEARANCES.find((item) => item === saved) ?? 'system';
}

/** Applies the saved choice. Called before the first screen shows. */
export const restoreAppearance = () =>
  read()
    .then(apply)
    .catch(() => {});

export function useAppearance() {
  const [setting, setSetting] = useState<AppearanceSetting>('system');

  useEffect(() => {
    read().then(setSetting);
  }, []);

  const choose = (next: AppearanceSetting) => {
    setSetting(next);
    apply(next);
    AsyncStorage.setItem(KEY, next);
  };

  return [setting, choose] as const;
}

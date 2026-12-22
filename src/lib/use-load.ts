import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

/**
 * Loads data whenever the screen comes into view, keeping what is already on
 * show while it does. `key` identifies whose data it is: a change starts afresh.
 */
export function useLoad<T>(load: () => Promise<T>, key: string, enabled = true) {
  const [state, setState] = useState<{ key: string; data: T | null; error: string | null }>({
    key,
    data: null,
    error: null,
  });
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    try {
      const data = await load();
      if (request === latest.current) setState({ key, data, error: null });
    } catch (error) {
      if (request !== latest.current) return;
      setState((previous) => ({
        key,
        data: previous.key === key ? previous.data : null,
        error: (error as Error).message,
      }));
    }
  }, [load, key]);

  useFocusEffect(
    useCallback(() => {
      if (enabled) reload();
      return () => {
        latest.current++;
      };
    }, [enabled, reload]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const current = state.key === key ? state : { data: null, error: null };
  const setData = (data: T) => setState({ key, data, error: null });
  return { ...current, reload, refresh, refreshing, setData };
}

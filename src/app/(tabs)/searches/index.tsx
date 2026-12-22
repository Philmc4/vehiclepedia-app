import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { HeaderActions } from '@/components/tab-stack';
import { useTabBarSpace } from '@/components/tab-bar';
import { Plate } from '@/components/plate';
import { Badge, Card, Empty, Icon, Loading, pressable, Txt } from '@/components/ui';
import { api } from '@/lib/api';
import { sentenceCase, timeAgo, titleCase } from '@/lib/format';
import { useSession } from '@/lib/session';
import { useTheme } from '@/lib/theme';
import type { HistoryItem } from '@/lib/types';
import { useLoad } from '@/lib/use-load';

const loadHistory = () => api.history();

function SearchRow({ item }: { item: HistoryItem }) {
  const theme = useTheme();
  const details = [item.year, sentenceCase(item.fuel), sentenceCase(item.colour)].filter(Boolean);
  return (
    <Pressable
      {...pressable(theme)}
      accessibilityRole="button"
      onPress={() => router.push(`/searches/vehicle/${item.registration}`)}>
      <Card style={styles.row}>
        <View style={styles.details}>
          <View style={styles.top}>
            <Plate registration={item.registration} size={16} />
            {item.premium && <Badge label="Premium" />}
          </View>
          <Txt variant="strong" numberOfLines={1}>
            {titleCase([item.make, item.model].filter(Boolean).join(' ')) || 'Unknown vehicle'}
          </Txt>
          <Txt variant="small" color="muted">
            {[...details, timeAgo(item.searchedAt)].join(' · ')}
          </Txt>
        </View>
        <Icon name="chevron" size={18} color="muted" />
      </Card>
    </Pressable>
  );
}

function SearchesScreenContent() {
  const tabBarSpace = useTabBarSpace();
  const theme = useTheme();
  const { session, ready } = useSession();
  const { data, error, refresh, refreshing, setData, reload } = useLoad(
    loadHistory,
    session?.user.id ?? 'anonymous',
    ready,
  );
  const [loadingMore, setLoadingMore] = useState(false);

  const loadMore = useCallback(async () => {
    if (!data?.hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await api.history(data.searches.length);
      const known = new Set(data.searches.map(({ id }) => id));
      setData({
        searches: [...data.searches, ...next.searches.filter(({ id }) => !known.has(id))],
        hasMore: next.hasMore,
      });
    } catch {
      // Reaching the end of the list again retries it.
    } finally {
      setLoadingMore(false);
    }
  }, [data, loadingMore, setData]);

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      data={data?.searches ?? []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <SearchRow item={item} />}
      contentContainerStyle={[styles.list, { paddingBottom: tabBarSpace }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.muted} />}
      onEndReached={loadMore}
      ListHeaderComponent={
        !session && data?.searches.length ? (
          <Txt variant="small" color="muted">
            Free searches are kept for today. Sign in to keep them for longer.
          </Txt>
        ) : undefined
      }
      ListEmptyComponent={
        error ? (
          <Empty
            icon="alert"
            title="Couldn't load searches"
            text={error}
            action={{ label: 'Try again', onPress: reload }}
          />
        ) : data ? (
          <Empty
            icon="history"
            title="No searches yet"
            text="Vehicles you check will be listed here."
            action={{ label: 'Check a vehicle', onPress: () => router.navigate('/') }}
          />
        ) : (
          <Loading />
        )
      }
      ListFooterComponent={loadingMore ? <ActivityIndicator color={theme.muted} /> : undefined}
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: 12, flexGrow: 1, padding: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  details: { flex: 1, gap: 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
});

export default function SearchesScreen() {
  return (
    <>
      <HeaderActions />
      <SearchesScreenContent />
    </>
  );
}

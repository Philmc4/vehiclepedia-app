import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorText,
  Icon,
  Loading,
  pressable,
  Segments,
  Txt,
} from '@/components/ui';
import { HeaderActions } from '@/components/tab-stack';
import { useTabBarSpace } from '@/components/tab-bar';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import {
  DEFAULT_FUELS,
  findStations,
  fuelLabel,
  type Place,
  type PricedStation,
  priceStations,
  sortFuels,
} from '@/lib/fuel';
import { FONT, useIsDark, useTheme } from '@/lib/theme';

const PLACE_KEY = 'fuel_place';
const SORTS = [
  { value: 'price', label: 'Cheapest' },
  { value: 'distance', label: 'Nearest' },
] as const;

type Result = Awaited<ReturnType<typeof findStations>>;

const openDirections = ({ lat, lng }: PricedStation) =>
  Linking.openURL(
    Platform.OS === 'ios'
      ? `https://maps.apple.com/?daddr=${lat},${lng}`
      : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
  );

function StationCard({ station }: { station: PricedStation }) {
  const theme = useTheme();
  const updated = timeAgo(station.updated);
  return (
    <Pressable
      {...pressable(theme)}
      accessibilityRole="button"
      accessibilityHint="Opens directions"
      onPress={() => openDirections(station)}>
      <Card style={styles.station}>
        <View style={styles.stationTop}>
          <View style={styles.flex}>
            <Txt variant="strong">{station.name}</Txt>
            <Txt variant="small" color="muted">
              {station.address}
            </Txt>
          </View>
          <View style={styles.price}>
            <Txt variant="title" color={station.cheapest ? 'good' : 'text'}>
              {station.price.toFixed(1)}p
            </Txt>
            <Txt variant="small" color="muted">
              {station.distance.toFixed(1)} mi
            </Txt>
          </View>
        </View>
        <View style={styles.badges}>
          {station.cheapest && <Badge label="Cheapest" tone="good" />}
          {station.tempClosed && <Badge label="Temporarily closed" tone="bad" />}
          {station.open24 && <Badge label="24 hours" />}
          {station.motorway && <Badge label="Motorway" />}
          <Txt variant="small" color="muted" style={styles.flex}>
            {updated && `Updated ${updated}`}
          </Txt>
          <Icon name="directions" size={20} color="muted" />
        </View>
      </Card>
    </Pressable>
  );
}

function FuelScreenContent() {
  const tabBarSpace = useTabBarSpace();
  const theme = useTheme();
  const isDark = useIsDark();
  const [place, setPlace] = useState<Place | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fuel, setFuel] = useState(DEFAULT_FUELS[0]);
  const [sort, setSort] = useState<'price' | 'distance'>('price');
  const latest = useRef(0);

  /** Runs a lookup, ignoring its answer if another has started since. */
  const show = async (find: () => Promise<Place>) => {
    const request = ++latest.current;
    Keyboard.dismiss();
    setBusy(true);
    setError(null);
    try {
      const found = await find();
      const stations = await findStations(found);
      if (request !== latest.current) return;
      setPlace(found);
      setResult(stations);
      AsyncStorage.setItem(PLACE_KEY, JSON.stringify(found));
    } catch (problem) {
      if (request === latest.current) setError((problem as Error).message);
    } finally {
      if (request === latest.current) setBusy(false);
    }
  };

  // Opens where they last looked.
  useEffect(() => {
    AsyncStorage.getItem(PLACE_KEY).then((saved) => {
      if (saved && !latest.current) show(async () => JSON.parse(saved));
    });
  }, []);

  const search = () => {
    const query = text.trim();
    if (query.length < 2) setError('Enter a postcode, town or city');
    else show(() => api.findPlace(query));
  };

  const locate = () =>
    show(async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        throw new Error('Location is turned off for Vehiclepedia. Search for a postcode or town instead.');
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }).catch(() => {
        throw new Error("We couldn't find your location. Search for a postcode or town instead.");
      });
      setText('');
      return { lat: coords.latitude, lng: coords.longitude, label: 'your location' };
    });

  const fuels = result?.meta.fuelTypes.length ? sortFuels(result.meta.fuelTypes) : DEFAULT_FUELS;
  const stations = useMemo(
    () => (result && place ? priceStations(result.stations, fuel, place, sort) : []),
    [result, place, fuel, sort],
  );

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      data={stations}
      keyExtractor={(station) => station.id}
      renderItem={({ item }) => <StationCard station={item} />}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.list, { paddingBottom: tabBarSpace }]}
      refreshControl={
        place ? (
          <RefreshControl
            refreshing={busy && stations.length > 0}
            onRefresh={() => show(async () => place)}
            tintColor={theme.muted}
          />
        ) : undefined
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.search}>
            <TextInput
              accessibilityLabel="Postcode, town or city"
              placeholder="Postcode, town or city"
              placeholderTextColor={theme.muted}
              selectionColor={theme.primary}
              keyboardAppearance={isDark ? 'dark' : 'light'}
              autoCorrect={false}
              returnKeyType="search"
              value={text}
              onChangeText={setText}
              onSubmitEditing={search}
              style={[
                styles.input,
                { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
              ]}
            />
            <View style={styles.locateClip}>
              <Pressable
                {...pressable(theme)}
                accessibilityRole="button"
                accessibilityLabel="Use my location"
                onPress={locate}>
                <View style={[styles.locate, { backgroundColor: theme.primary }]}>
                  <Icon name="locate" color="onPrimary" />
                </View>
              </Pressable>
            </View>
          </View>
          <ErrorText>{error}</ErrorText>
          {result && (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={styles.fuels}
                contentContainerStyle={styles.fuelsContent}>
                {fuels.map((code) => {
                  const selected = code === fuel;
                  return (
                    <Pressable
                      key={code}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setFuel(code)}
                      style={[styles.chip, { backgroundColor: selected ? theme.primary : theme.sunken }]}>
                      <Txt
                        variant="small"
                        color={selected ? 'onPrimary' : 'text'}
                        style={{ fontFamily: FONT.semibold }}>
                        {fuelLabel(code)}
                      </Txt>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <Segments label="Sort by" options={[...SORTS]} value={sort} onChange={setSort} />
              {place && stations.length > 0 && (
                <Txt variant="small" color="muted">
                  Near {place.label}. Pence per litre, checked {timeAgo(result.meta.pricesSyncedAt)}.
                </Txt>
              )}
            </>
          )}
        </View>
      }
      ListEmptyComponent={
        busy ? (
          <Loading label="Finding stations" />
        ) : result ? (
          <Empty
            icon="fuel"
            title="No stations found"
            text={`Nobody near ${place?.label} is reporting a price for ${fuelLabel(fuel).toLowerCase()}. Prices cover the UK only.`}
          />
        ) : (
          <View style={styles.start}>
            <Txt color="muted">See live petrol and diesel prices at UK stations near you.</Txt>
            <Button kind="secondary" icon="locate" label="Use my location" onPress={locate} />
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { gap: 12, flexGrow: 1, padding: 20 },
  header: { gap: 14 },
  search: { flexDirection: 'row', gap: 10 },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    paddingHorizontal: 16,
    fontFamily: FONT.regular,
    fontSize: 17,
  },
  locateClip: { borderRadius: 16, borderCurve: 'continuous', overflow: 'hidden' },
  locate: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  // Lets the row of fuels scroll to the edges of the screen.
  fuels: { marginHorizontal: -20 },
  fuelsContent: { gap: 8, paddingHorizontal: 20 },
  chip: { minHeight: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center' },
  station: { gap: 10 },
  stationTop: { flexDirection: 'row', gap: 12 },
  price: { alignItems: 'flex-end' },
  badges: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  start: { gap: 16, paddingTop: 8 },
});

export default function FuelScreen() {
  return (
    <>
      <HeaderActions />
      <FuelScreenContent />
    </>
  );
}

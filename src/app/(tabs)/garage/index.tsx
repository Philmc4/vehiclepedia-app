import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Due } from '@/components/due';
import { HeaderActions } from '@/components/tab-stack';
import { useTabBarSpace } from '@/components/tab-bar';
import { Plate } from '@/components/plate';
import { Button, Card, Empty, Icon, Loading, pressable, Txt } from '@/components/ui';
import { api } from '@/lib/api';
import { titleCase } from '@/lib/format';
import { useSession } from '@/lib/session';
import { useTheme } from '@/lib/theme';
import type { GarageVehicle } from '@/lib/types';
import { useLoad } from '@/lib/use-load';
import { motStatus, taxStatus } from '@/lib/vehicle';

function VehicleCard({ vehicle, onRemoved }: { vehicle: GarageVehicle; onRemoved: () => void }) {
  const theme = useTheme();
  const [removing, setRemoving] = useState(false);
  const mot = motStatus(vehicle.motStatus);
  const tax = taxStatus(vehicle.taxStatus);
  const reminders = [vehicle.motAlert, vehicle.taxAlert, vehicle.insuranceAlert].filter(Boolean).length;

  const remove = async () => {
    setRemoving(true);
    try {
      await api.removeFromGarage(vehicle.id);
      onRemoved();
    } catch (error) {
      Alert.alert("Couldn't remove vehicle", (error as Error).message);
      setRemoving(false);
    }
  };

  const confirmRemove = () =>
    Alert.alert(`Remove ${vehicle.registration}?`, 'Its reminders will stop too.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: remove },
    ]);

  return (
    <Card style={[styles.card, removing && styles.removing]}>
      <View style={styles.top}>
        <Pressable
          {...pressable(theme)}
          accessibilityRole="button"
          accessibilityHint="Opens the report"
          onPress={() => router.push(`/garage/vehicle/${vehicle.registration}`)}
          style={styles.heading}>
          <Plate registration={vehicle.registration} />
          <Txt variant="strong">
            {titleCase([vehicle.make, vehicle.model].filter(Boolean).join(' '))} {vehicle.year}
          </Txt>
        </Pressable>
        <Pressable
          {...pressable(theme)}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${vehicle.registration}`}
          disabled={removing}
          hitSlop={12}
          onPress={confirmRemove}>
          <Icon name="trash" size={20} color="muted" />
        </Pressable>
      </View>
      <View style={styles.tiles}>
        <Due label="MOT" status={mot.label} tone={mot.tone} date={vehicle.motExpiry} />
        <Due label="Tax" status={tax.label} tone={tax.tone} date={vehicle.taxExpiry} />
      </View>
      <Button
        kind="secondary"
        icon="bell"
        label={reminders ? `Reminders (${reminders} on)` : 'Set reminders'}
        onPress={() => router.push(`/reminders/${vehicle.id}`)}
      />
    </Card>
  );
}

function GarageScreenContent() {
  const tabBarSpace = useTabBarSpace();
  const theme = useTheme();
  const { session, ready } = useSession();
  const { data, error, reload, refresh, refreshing } = useLoad(
    api.garage,
    session?.user.id ?? '',
    Boolean(session),
  );

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      data={session ? (data ?? []) : []}
      keyExtractor={(vehicle) => vehicle.id}
      renderItem={({ item }) => <VehicleCard vehicle={item} onRemoved={reload} />}
      contentContainerStyle={[styles.list, { paddingBottom: tabBarSpace }]}
      refreshControl={
        session ? (
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.muted} />
        ) : undefined
      }
      ListEmptyComponent={
        ready && !session ? (
          <Empty
            icon="garage"
            title="Keep your vehicles here"
            text="Sign in to save vehicles and get MOT, tax and insurance reminders by email and on this phone."
            action={{ label: 'Sign in', onPress: () => router.push('/sign-in') }}
          />
        ) : error ? (
          <Empty
            icon="alert"
            title="Couldn't load your garage"
            text={error}
            action={{ label: 'Try again', onPress: reload }}
          />
        ) : data ? (
          <Empty
            icon="garage"
            title="Your garage is empty"
            text="Check a vehicle, then choose Add to garage on its report."
            action={{ label: 'Check a vehicle', onPress: () => router.navigate('/') }}
          />
        ) : (
          <Loading />
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: 16, flexGrow: 1, padding: 20 },
  card: { gap: 14 },
  removing: { opacity: 0.5 },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  heading: { flex: 1, gap: 8 },
  tiles: { flexDirection: 'row', gap: 10 },
});

export default function GarageScreen() {
  return (
    <>
      <HeaderActions />
      <GarageScreenContent />
    </>
  );
}

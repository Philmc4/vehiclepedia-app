import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { Plate } from '@/components/plate';
import { Toggle } from '@/components/switch';
import { Button, Card, Empty, Loading, Txt } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { enablePush } from '@/lib/push';
import { useSession } from '@/lib/session';
import type { GarageVehicle, Reminders } from '@/lib/types';
import { useLoad } from '@/lib/use-load';

function Row({
  title,
  detail,
  value,
  onChange,
}: {
  title: string;
  detail: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Txt variant="strong">{title}</Txt>
        <Txt variant="small" color="muted">
          {detail}
        </Txt>
      </View>
      <Toggle accessibilityLabel={title} value={value} onValueChange={onChange} />
    </View>
  );
}

function RemindersForm({ vehicle }: { vehicle: GarageVehicle }) {
  const [reminders, setReminders] = useState<Reminders>({
    motAlert: vehicle.motAlert,
    taxAlert: vehicle.taxAlert,
    insuranceAlert: vehicle.insuranceAlert,
    insuranceExpiry: vehicle.insuranceExpiry?.slice(0, 10) ?? null,
  });
  const [saving, setSaving] = useState(false);
  const update = (change: Partial<Reminders>) => setReminders({ ...reminders, ...change });

  const save = async () => {
    if (reminders.insuranceAlert && !reminders.insuranceExpiry) {
      Alert.alert('Choose your insurance renewal date', 'We need it to know when to remind you.');
      return;
    }
    setSaving(true);
    try {
      await api.saveReminders(vehicle.id, reminders);
      const wantsReminders = reminders.motAlert || reminders.taxAlert || reminders.insuranceAlert;
      const push = wantsReminders ? await enablePush({ ask: true }) : 'on';
      router.back();
      if (push === 'denied') {
        Alert.alert(
          'Reminders saved',
          "You'll get them by email. To get them on this phone too, allow notifications in Settings.",
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ],
        );
      }
    } catch (error) {
      Alert.alert("Couldn't save reminders", (error as Error).message);
      setSaving(false);
    }
  };

  const expires = (date: string | null) => (date ? `Expires ${formatDate(date)}` : 'No date held yet');

  return (
    <>
      <Plate registration={vehicle.registration} size={22} />
      <Txt color="muted">We’ll email you and send a notification to this phone 4 weeks before each date.</Txt>
      <Card style={styles.card}>
        <Row
          title="MOT"
          detail={expires(vehicle.motExpiry)}
          value={reminders.motAlert}
          onChange={(motAlert) => update({ motAlert })}
        />
        <Row
          title="Tax"
          detail={expires(vehicle.taxExpiry)}
          value={reminders.taxAlert}
          onChange={(taxAlert) => update({ taxAlert })}
        />
        <Row
          title="Insurance"
          detail="Add your renewal date below"
          value={reminders.insuranceAlert}
          onChange={(insuranceAlert) => update({ insuranceAlert })}
        />
        <View style={styles.row}>
          <Txt>Renewal date</Txt>
          <DateField
            value={reminders.insuranceExpiry}
            onChange={(insuranceExpiry) => update({ insuranceExpiry, insuranceAlert: true })}
          />
        </View>
      </Card>
      <Button label="Save" onPress={save} loading={saving} />
    </>
  );
}

export default function RemindersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const { data, error, reload } = useLoad(api.garage, session?.user.id ?? '', Boolean(session));
  const vehicle = data?.find((item) => String(item.id) === id);

  return (
    <>
      <Stack.Screen options={{ title: 'Reminders' }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        {vehicle ? (
          <RemindersForm vehicle={vehicle} />
        ) : error || data ? (
          <Empty
            icon="alert"
            title="Couldn't load reminders"
            text={error ?? 'This vehicle is no longer in your garage.'}
            action={{ label: 'Try again', onPress: reload }}
          />
        ) : (
          <Loading />
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  card: { paddingVertical: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 64,
  },
  text: { flex: 1 },
});

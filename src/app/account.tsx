import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button, Card, type Segment, Segments, Txt } from '@/components/ui';
import { type AppearanceSetting, useAppearance } from '@/lib/appearance';
import { useSession } from '@/lib/session';

const APPEARANCES: Segment<AppearanceSetting>[] = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function AccountScreen() {
  const { session, signOut } = useSession();
  const [appearance, setAppearance] = useAppearance();
  const [leaving, setLeaving] = useState(false);

  const leave = async () => {
    setLeaving(true);
    await signOut();
    setLeaving(false);
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Account' }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          {session ? (
            <>
              <View>
                <Txt variant="small" color="muted">
                  Signed in as
                </Txt>
                <Txt variant="strong">{session.user.email}</Txt>
              </View>
              <Button label="Sign out" kind="secondary" onPress={leave} loading={leaving} />
            </>
          ) : (
            <>
              <Txt>Sign in to keep a garage, save your searches and get reminders.</Txt>
              <Button label="Sign in" onPress={() => router.push('/sign-in')} />
            </>
          )}
        </Card>
        <Card style={styles.card}>
          <Txt variant="strong">Appearance</Txt>
          <Segments label="Appearance" options={APPEARANCES} value={appearance} onChange={setAppearance} />
        </Card>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  card: { gap: 14 },
});

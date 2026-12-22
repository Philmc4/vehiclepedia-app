import { GlassView } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Logo } from '@/components/logo';
import { PlateInput } from '@/components/plate';
import { useTabBarSpace } from '@/components/tab-bar';
import { Button, ErrorText, HAS_GLASS, Icon, Txt } from '@/components/ui';
import { api } from '@/lib/api';
import { keepReport } from '@/lib/reports';
import { FONT, HERO, useTheme } from '@/lib/theme';

const HERO_IMAGE = require('../../../../assets/hero.jpg');
/** Height of the photo below the status bar. */
const HERO_HEIGHT = 300;
/** How far the sheet overlaps the hero. */
const OVERLAP = 28;

function AccountButton() {
  const button = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Account and settings"
      onPress={() => router.push('/account')}
      style={styles.accountTap}>
      <Icon name="person" size={24} color="onPrimary" />
    </Pressable>
  );
  if (HAS_GLASS) {
    return (
      <GlassView isInteractive colorScheme="dark" style={styles.account}>
        {button}
      </GlassView>
    );
  }
  return <View style={[styles.account, styles.accountSolid]}>{button}</View>;
}

export default function SearchScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const tabBarSpace = useTabBarSpace();
  const [registration, setRegistration] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = async () => {
    if (loading) return;
    if (registration.length < 2) {
      setError('Enter a registration number');
      return;
    }
    Keyboard.dismiss();
    setLoading(true);
    setError(null);
    try {
      const report = keepReport(await api.search(registration));
      router.push(`/vehicle/${report.registration}`);
      setRegistration('');
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.fill, { backgroundColor: theme.background }]}>
      {/* White status bar text over the dark hero, only while this tab shows. */}
      {focused && <StatusBar style="light" />}
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        bounces={false}
        contentContainerStyle={{ paddingBottom: (Platform.OS === 'ios' ? insets.bottom : 0) + tabBarSpace }}>
        <View style={[styles.hero, { height: insets.top + HERO_HEIGHT }]}>
          <Image
            source={HERO_IMAGE}
            contentFit="cover"
            contentPosition={{ top: '58%', left: '50%' }}
            style={StyleSheet.absoluteFill}
            accessibilityLabel="A sports car parked above a loch at sunset"
          />
          {/* Darkens the sky so the title stays readable. */}
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#0B1220" stopOpacity="0.7" />
                <Stop offset="0.45" stopColor="#0B1220" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#shade)" />
          </Svg>
          <View style={[styles.bar, { marginTop: insets.top }]}>
            <View
              style={styles.brandRow}
              accessible
              accessibilityRole="header"
              accessibilityLabel="Vehiclepedia">
              <Logo size={30} />
              <Txt variant="title" style={styles.brand}>
                Vehiclepedia
              </Txt>
            </View>
            <AccountButton />
          </View>
        </View>

        <View style={[styles.sheet, { backgroundColor: theme.background }]}>
          <View style={styles.intro}>
            <Txt variant="display" style={styles.title}>
              Vehicle check
            </Txt>
            <Txt color="muted">Free MOT, tax and mileage check.</Txt>
          </View>
          <PlateInput
            value={registration}
            editable={!loading}
            onChangeText={(value) => {
              setRegistration(value);
              setError(null);
            }}
            onSubmitEditing={search}
          />
          <ErrorText>{error}</ErrorText>
          <Button icon="search" label="Check vehicle" onPress={search} loading={loading} />
          <View style={styles.note}>
            <Icon name="shield" size={16} color="muted" />
            <Txt variant="small" color="muted">
              No account needed
            </Txt>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hero: { backgroundColor: HERO, overflow: 'hidden' },
  bar: {
    height: 56,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brand: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 24, letterSpacing: -0.4 },
  account: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden' },
  accountSolid: { backgroundColor: 'rgba(255,255,255,0.14)' },
  accountTap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sheet: {
    marginTop: -OVERLAP,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderCurve: 'continuous',
    paddingHorizontal: 20,
    paddingTop: 28,
    gap: 16,
  },
  intro: { gap: 6, marginBottom: 6 },
  title: { fontSize: 34, lineHeight: 40 },
  note: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});

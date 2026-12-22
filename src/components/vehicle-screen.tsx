import { File, Paths } from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { ReportBody } from '@/components/report';
import { useTabBarSpace } from '@/components/tab-bar';
import { HeaderActions } from '@/components/tab-stack';
import { Button, Empty, Loading, Notice } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { cleanPlate } from '@/lib/format';
import { getReport, keepReport } from '@/lib/reports';
import { useSession } from '@/lib/session';
import type { Report } from '@/lib/types';

const PAYMENT_CHECKS = 15;
const PAYMENT_CHECK_MS = 3000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type PaymentState = 'none' | 'opening' | 'left' | 'confirming' | 'slow';

/**
 * Opens the report on the website, where the buyer pays. Then
 * watches for the premium report, which appears once Stripe has told the
 * server about the payment.
 */
function usePayment(registration: string, paid: boolean, onReport: (report: Report) => void) {
  const [state, setState] = useState<PaymentState>('none');
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const confirm = useCallback(
    async (checks: number) => {
      for (let i = 0; i < checks && mounted.current; i++) {
        const report = await api.report(registration).catch(() => null);
        if (!mounted.current) return true;
        if (report?.premium) {
          onReport(report);
          setState('none');
          return true;
        }
        if (i < checks - 1) await wait(PAYMENT_CHECK_MS);
      }
      return false;
    },
    [registration, onReport],
  );

  // Back from the payment page through its link.
  useEffect(() => {
    if (!paid || getReport(registration)?.premium) return;
    router.setParams({ paid: undefined });
    (async () => {
      setState('confirming');
      if (!(await confirm(PAYMENT_CHECKS)) && mounted.current) setState('slow');
    })();
  }, [paid, registration, confirm]);

  // Back without it, by switching apps. They may or may not have paid.
  useEffect(() => {
    if (state !== 'left') return;
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') confirm(3);
    });
    return () => subscription.remove();
  }, [state, confirm]);

  const buy = async () => {
    setState('opening');
    try {
      // The website's report for this registration. It asks them to sign in,
      // or to switch account, if the browser isn't on the app's account.
      await Linking.openURL(await api.upgradeUrl(registration));
      setState('left');
    } catch (error) {
      setState('none');
      Alert.alert("Couldn't open the payment page", (error as Error).message);
    }
  };

  return { state, buy };
}

export default function VehicleScreen() {
  const params = useLocalSearchParams<{ reg: string; paid?: string }>();
  const registration = cleanPlate(params.reg);
  const tabBarSpace = useTabBarSpace();
  const { session, ready } = useSession();

  const [report, setReport] = useState<Report | null>(() => getReport(registration));
  const [error, setError] = useState<ApiError | null>(null);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [sharing, setSharing] = useState(false);

  const show = useCallback((next: Report) => {
    setReport(keepReport(next));
    setError(null);
  }, []);

  const load = useCallback(() => api.report(registration).then(show, setError), [registration, show]);
  useEffect(() => {
    if (ready && !report) load();
  }, [ready, report, load]);

  const payment = usePayment(registration, params.paid === '1', show);

  const searchAgain = async () => {
    setSearching(true);
    await api.search(registration).then(show, setError);
    setSearching(false);
  };

  const addToGarage = async () => {
    if (!session) {
      router.push('/sign-in');
      return;
    }
    setAdding(true);
    try {
      await api.addToGarage(registration).catch(async (problem: ApiError) => {
        // Searched before signing in, so the account doesn't have it yet.
        if (problem.status !== 404) throw problem;
        await api.search(registration);
        await api.addToGarage(registration);
      });
      setAdded(true);
    } catch (problem) {
      if ((problem as ApiError).status === 409) setAdded(true);
      else Alert.alert("Couldn't add to garage", (problem as Error).message);
    } finally {
      setAdding(false);
    }
  };

  const share = async () => {
    if (!report || sharing) return;
    setSharing(true);
    try {
      const pdf = await api.pdf(registration, report.premium);
      const file = new File(Paths.cache, `${registration}_report.pdf`);
      file.create({ overwrite: true });
      await file.write(new Uint8Array(pdf));
      await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
    } catch (problem) {
      Alert.alert("Couldn't share the report", (problem as Error).message);
    } finally {
      setSharing(false);
    }
  };

  return (
    <>
      <HeaderActions onShare={report ? share : undefined} sharing={sharing} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace }]}>
        {report ? (
          <>
            {payment.state === 'confirming' && (
              <Notice tone="neutral" title="Payment received">
                Getting your premium report. This usually takes a few seconds.
              </Notice>
            )}
            {payment.state === 'slow' && (
              <Notice tone="warn" title="Your report is taking longer than usual">
                You don’t need to pay again. We’ll email the report to you, and it will show here when it’s
                ready.
              </Notice>
            )}
            <ReportBody
              report={report}
              onBuy={payment.buy}
              buying={payment.state === 'opening' || payment.state === 'confirming'}
            />
            <View style={styles.actions}>
              {added ? (
                <Button
                  kind="secondary"
                  icon="garage"
                  label="In your garage. Set reminders"
                  onPress={() => router.navigate('/garage')}
                />
              ) : (
                <Button icon="garage" label="Add to garage" onPress={addToGarage} loading={adding} />
              )}
            </View>
          </>
        ) : error ? (
          error.status === 404 ? (
            <Empty
              icon="car"
              title={registration}
              text="This report isn't saved any more. Check the vehicle again to see it."
              action={{ label: 'Check vehicle', onPress: searchAgain, loading: searching }}
            />
          ) : (
            <Empty
              icon="alert"
              title="Couldn't load the report"
              text={error.message}
              action={{ label: 'Try again', onPress: load }}
            />
          )
        ) : (
          <Loading />
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  // iOS leaves room between the floating header buttons and the plate.
  content: { flexGrow: 1, padding: 20, paddingTop: Platform.OS === 'ios' ? 36 : 20, gap: 24 },
  actions: { gap: 12 },
});

import { router, Stack } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { Button, ErrorText, Txt } from '@/components/ui';
import { SITE_URL } from '@/lib/config';
import { supabase } from '@/lib/supabase';
import { FONT, useIsDark, useTheme } from '@/lib/theme';

export default function SignInScreen() {
  const theme = useTheme();
  const isDark = useIsDark();
  const password = useRef<{ focus: () => void } | null>(null);
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    if (!form.email.trim() || !form.password) {
      setError('Enter your email and password');
      return;
    }
    setLoading(true);
    setError(null);
    const { error: problem } = await supabase.auth
      .signInWithPassword({ email: form.email.trim(), password: form.password })
      .catch(() => ({ error: { message: 'Check your connection and try again.' } }));
    setLoading(false);
    if (problem) setError(problem.message);
    else router.back();
  };

  const field: TextInputProps = {
    placeholderTextColor: theme.muted,
    selectionColor: theme.primary,
    keyboardAppearance: isDark ? 'dark' : 'light',
    autoCapitalize: 'none',
    autoCorrect: false,
    editable: !loading,
    style: [styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }],
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Sign in' }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}>
        <Txt color="muted">Use your Vehiclepedia account to keep a garage and get reminders.</Txt>
        <TextInput
          {...field}
          accessibilityLabel="Email"
          placeholder="Email"
          keyboardType="email-address"
          textContentType="username"
          autoComplete="email"
          returnKeyType="next"
          submitBehavior="submit"
          value={form.email}
          onChangeText={(email) => setForm({ ...form, email })}
          onSubmitEditing={() => password.current?.focus()}
        />
        <TextInput
          {...field}
          ref={(input) => {
            password.current = input;
          }}
          accessibilityLabel="Password"
          placeholder="Password"
          secureTextEntry
          textContentType="password"
          autoComplete="current-password"
          returnKeyType="go"
          value={form.password}
          onChangeText={(value) => setForm({ ...form, password: value })}
          onSubmitEditing={signIn}
        />
        <ErrorText>{error}</ErrorText>
        <Button label="Sign in" onPress={signIn} loading={loading} />
        <View style={styles.links}>
          <Button
            kind="secondary"
            label="Create account"
            style={styles.link}
            onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/auth/register`)}
          />
          <Button
            kind="secondary"
            label="Forgot password"
            style={styles.link}
            onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/auth/forgot-password`)}
          />
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  input: {
    minHeight: 54,
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    paddingHorizontal: 16,
    fontFamily: FONT.regular,
    fontSize: 17,
  },
  links: { flexDirection: 'row', gap: 10 },
  link: { flex: 1 },
});

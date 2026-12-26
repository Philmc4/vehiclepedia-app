import {
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type TextProps,
  View,
  type ViewStyle,
} from "react-native";

import { FONT, type Theme, useTheme } from "@/lib/theme";
import type { Tone } from "@/lib/vehicle";

/** iOS 26 and later. Everything else gets solid bars. */
export const HAS_GLASS =
  Platform.OS === "ios" &&
  isLiquidGlassAvailable() &&
  isGlassEffectAPIAvailable();

const TEXT = StyleSheet.create({
  display: {
    fontFamily: FONT.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.6,
  },
  title: {
    fontFamily: FONT.semibold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.2,
  },
  strong: { fontFamily: FONT.semibold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: FONT.regular, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: FONT.regular, fontSize: 14, lineHeight: 20 },
});

type TxtProps = TextProps & {
  variant?: keyof typeof TEXT;
  color?: keyof Theme;
};

export function Txt({
  variant = "body",
  color = "text",
  style,
  ...props
}: TxtProps) {
  const theme = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={variant === "display" ? 1.4 : 1.8}
      {...props}
      style={[TEXT[variant], { color: theme[color] }, style]}
    />
  );
}

const ICONS = {
  search: { ios: "magnifyingglass", android: "search", web: "search" },
  garage: { ios: "door.garage.closed", android: "garage", web: "garage" },
  history: { ios: "clock", android: "history", web: "history" },
  fuel: {
    ios: "fuelpump",
    android: "local_gas_station",
    web: "local_gas_station",
  },
  car: { ios: "car", android: "directions_car", web: "directions_car" },
  motorbike: { ios: "motorcycle", android: "two_wheeler", web: "two_wheeler" },
  truck: { ios: "truck.box", android: "local_shipping", web: "local_shipping" },
  share: { ios: "square.and.arrow.up", android: "share", web: "share" },
  bell: { ios: "bell", android: "notifications", web: "notifications" },
  trash: { ios: "trash", android: "delete", web: "delete" },
  lock: { ios: "lock.fill", android: "lock", web: "lock" },
  check: {
    ios: "checkmark.circle.fill",
    android: "check_circle",
    web: "check_circle",
  },
  alert: {
    ios: "exclamationmark.triangle.fill",
    android: "warning",
    web: "warning",
  },
  unknown: {
    ios: "minus.circle",
    android: "do_not_disturb_on",
    web: "do_not_disturb_on",
  },
  chevron: {
    ios: "chevron.right",
    android: "chevron_right",
    web: "chevron_right",
  },
  expand: { ios: "chevron.down", android: "expand_more", web: "expand_more" },
  locate: { ios: "location", android: "my_location", web: "my_location" },
  directions: {
    ios: "arrow.triangle.turn.up.right.diamond",
    android: "directions",
    web: "directions",
  },
  person: {
    ios: "person.crop.circle",
    android: "account_circle",
    web: "account_circle",
  },
  close: { ios: "xmark", android: "close", web: "close" },
  shield: {
    ios: "checkmark.shield",
    android: "verified_user",
    web: "verified_user",
  },
} satisfies Record<string, SymbolViewProps["name"]>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 22,
  color = "text",
}: {
  name: IconName;
  size?: number;
  color?: keyof Theme;
}) {
  const theme = useTheme();
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={theme[color]}
      style={{ width: size, height: size }}
    />
  );
}

export const vehicleIcon = (typeApproval?: string | null): IconName =>
  typeApproval?.startsWith("L")
    ? "motorbike"
    : typeApproval?.startsWith("N")
      ? "truck"
      : "car";

export function Card({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Dims on iOS, ripples on Android. */
export const pressable = (theme: Theme) => ({
  android_ripple: { color: theme.border, foreground: true },
  style: ({ pressed }: { pressed: boolean }) => ({
    opacity: Platform.OS !== "android" && pressed ? 0.6 : 1,
  }),
});

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: "primary" | "secondary" | "premium" | "danger";
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  kind = "primary",
  icon,
  loading,
  disabled,
  style,
}: ButtonProps) {
  const theme = useTheme();
  const [background, foreground] = {
    primary: ["primary", "onPrimary"],
    secondary: ["sunken", "text"],
    premium: ["premium", "onPrimary"],
    danger: ["badSoft", "bad"],
  }[kind] as [keyof Theme, keyof Theme];
  const inactive = disabled || loading;

  return (
    <View style={[styles.buttonClip, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: inactive, busy: loading }}
        disabled={inactive}
        onPress={onPress}
        android_ripple={{ color: "rgba(128,128,128,0.35)", foreground: true }}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: theme[background],
            opacity: disabled
              ? 0.45
              : pressed && Platform.OS !== "android"
                ? 0.75
                : 1,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator color={theme[foreground]} />
        ) : (
          <>
            {icon && <Icon name={icon} size={20} color={foreground} />}
            <Txt variant="strong" color={foreground} style={styles.buttonLabel}>
              {label}
            </Txt>
          </>
        )}
      </Pressable>
    </View>
  );
}

const TONES: Record<
  Tone,
  { color: keyof Theme; soft: keyof Theme; icon: IconName }
> = {
  good: { color: "good", soft: "goodSoft", icon: "check" },
  bad: { color: "bad", soft: "badSoft", icon: "alert" },
  warn: { color: "warn", soft: "warnSoft", icon: "alert" },
  neutral: { color: "muted", soft: "sunken", icon: "unknown" },
};
export const toneStyle = (tone: Tone) => TONES[tone];

export function Badge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: Tone;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: theme[TONES[tone].soft] }]}>
      <Txt variant="small" color={TONES[tone].color} style={styles.badgeLabel}>
        {label}
      </Txt>
    </View>
  );
}

/** A tinted box for something the person should read. */
export function Notice({
  tone,
  title,
  children,
}: {
  tone: Tone;
  title: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  const { color, soft, icon } = TONES[tone];
  return (
    <View style={[styles.notice, { backgroundColor: theme[soft] }]}>
      <View style={styles.noticeTitle}>
        <Icon name={icon} size={18} color={color} />
        <Txt variant="strong" color={color} style={styles.flex}>
          {title}
        </Txt>
      </View>
      <Txt variant="small">{children}</Txt>
    </View>
  );
}

export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <Txt
      variant="small"
      color="bad"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      {children}
    </Txt>
  );
}

export type Segment<T extends string> = { value: T; label: string };

export function Segments<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="tablist"
      style={[styles.segments, { backgroundColor: theme.sunken }]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[
              styles.segment,
              selected && { backgroundColor: theme.surface },
            ]}
          >
            <Txt
              variant="small"
              color={selected ? "text" : "muted"}
              numberOfLines={1}
              style={{ fontFamily: selected ? FONT.semibold : FONT.medium }}
            >
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Fills a screen that has nothing to list. */
export function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon: IconName;
  title: string;
  text: string;
  action?: ButtonProps;
}) {
  return (
    <View style={styles.empty}>
      <Icon name={icon} size={40} color="muted" />
      <Txt variant="title" style={styles.centred}>
        {title}
      </Txt>
      <Txt color="muted" style={styles.centred}>
        {text}
      </Txt>
      {action && <Button {...action} style={styles.emptyAction} />}
    </View>
  );
}

export function Loading({ label }: { label?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.empty}>
      <ActivityIndicator color={theme.muted} size="large" />
      {label && <Txt color="muted">{label}</Txt>}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centred: { textAlign: "center" },
  card: {
    borderRadius: 20,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
  },
  // Android ripples ignore rounded corners unless a parent clips them.
  buttonClip: {
    borderRadius: 16,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  button: {
    minHeight: 52,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonLabel: { textAlign: "center", flexShrink: 1 },
  // The parent places it: use alignItems there, or it stretches to fill a column.
  badge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeLabel: {
    fontFamily: FONT.semibold,
    fontSize: 13,
    lineHeight: 18,
  },
  notice: { borderRadius: 16, borderCurve: "continuous", padding: 14, gap: 6 },
  noticeTitle: { flexDirection: "row", alignItems: "center", gap: 8 },
  segments: { flexDirection: "row", borderRadius: 12, padding: 3 },
  segment: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 56,
    paddingHorizontal: 16,
  },
  emptyAction: { marginTop: 8, minWidth: 200 },
});

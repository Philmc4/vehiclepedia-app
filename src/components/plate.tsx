import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";

import { cleanPlate, spacePlate } from "@/lib/format";
import { FONT, PLATE } from "@/lib/theme";

function Band({ size }: { size: number }) {
  return (
    <View style={[styles.band, { width: size * 1.3 }]}>
      <Text
        allowFontScaling={false}
        style={[styles.bandText, { fontSize: size * 0.42 }]}
      >
        UK
      </Text>
    </View>
  );
}

/** A registration shown as a rear number plate. */
export function Plate({
  registration,
  size = 18,
}: {
  registration: string;
  size?: number;
}) {
  return (
    <View
      accessible
      accessibilityLabel={registration.split("").join(" ")}
      style={[
        styles.plate,
        { borderRadius: size * 0.36, alignSelf: "flex-start" },
      ]}
    >
      <Band size={size} />
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        style={[
          styles.text,
          {
            fontSize: size,
            lineHeight: size * 1.35,
            paddingHorizontal: size * 0.5,
            paddingVertical: size * 0.18,
          },
        ]}
      >
        {spacePlate(registration)}
      </Text>
    </View>
  );
}

type InputProps = Omit<
  TextInputProps,
  "ref" | "value" | "onChangeText" | "style"
> & {
  value: string;
  onChangeText: (registration: string) => void;
};

/** The search box: type a registration straight onto the plate. */
export function PlateInput({ value, onChangeText, ...props }: InputProps) {
  return (
    <View style={[styles.plate, styles.inputPlate]}>
      <Band size={34} />
      <TextInput
        {...props}
        accessibilityLabel="Registration number"
        value={value}
        onChangeText={(text) => onChangeText(cleanPlate(text).slice(0, 8))}
        placeholder="ENTER REG"
        placeholderTextColor="rgba(20,24,31,0.45)"
        selectionColor={PLATE.band}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        spellCheck={false}
        returnKeyType="search"
        maxFontSizeMultiplier={1}
        // Stops Android keyboards autocorrecting, which duplicates letters here.
        keyboardType={
          Platform.OS === "android" ? "visible-password" : "default"
        }
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  plate: {
    flexDirection: "row",
    backgroundColor: PLATE.background,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  inputPlate: { borderRadius: 16, height: 70, alignSelf: "stretch" },
  band: {
    backgroundColor: PLATE.band,
    alignItems: "center",
    justifyContent: "center",
  },
  bandText: { color: "#FFFFFF", fontFamily: FONT.bold },
  text: { color: PLATE.text, fontFamily: FONT.bold, letterSpacing: 1 },
  input: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 14,
    color: PLATE.text,
    fontFamily: FONT.bold,
    fontSize: 32,
    letterSpacing: 2,
    textAlign: "center",
    ...(Platform.OS === "web" && { outlineStyle: "none" as never }),
  },
});

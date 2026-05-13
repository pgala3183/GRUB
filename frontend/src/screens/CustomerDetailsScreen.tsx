import React, { useLayoutEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { HostEmblem } from "../components/HostEmblem";
import { pixelShadowLg, pixelShadowSm, theme } from "../constants/theme";
import { useAppStore } from "../store/useAppStore";

const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

export default function CustomerDetailsScreen() {
  const navigation = useNavigation<any>();
  const setCustomerProfile = useAppStore((s) => s.setCustomerProfile);
  const existingProfile = useAppStore((s) => s.customerProfile);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [guestCount, setGuestCount] = useState(2);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    if (existingProfile) {
      setName(existingProfile.name);
      setPhone(existingProfile.phone);
      setEmail(existingProfile.email);
      setGuestCount(existingProfile.guestCount);
    }
  }, [existingProfile]);

  const onContinue = () => {
    const n = name.trim();
    if (!n) {
      setError("Please enter your name.");
      return;
    }
    if (!phone.trim()) {
      setError("Please enter a phone number for order updates.");
      return;
    }
    if (!email.trim() || !emailOk(email)) {
      setError("Please enter a valid email for order updates.");
      return;
    }
    if (guestCount < 1 || guestCount > 99) {
      setError("Guest count should be between 1 and 99.");
      return;
    }
    setError(null);
    setCustomerProfile({
      name: n,
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      guestCount
    });
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.replace("Root");
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.logoRow}>
              <Text style={styles.logoText}>🍽 GRUB</Text>
              <View style={styles.betaBadge}>
                <Text style={styles.betaText}>BETA</Text>
              </View>
            </View>
            <Text style={styles.title}>YOUR TABLE</Text>
            <Text style={styles.subtitle}>We will use this to send order updates and seat your party.</Text>
          </View>

          <View style={styles.heroCard}>
            <View style={styles.imageFrame}>
              <HostEmblem variant="hero" />
            </View>
            <Text style={styles.heroCaption}>AT YOUR TABLE</Text>
            <Text style={styles.heroHint}>Tap continue when your party details are set.</Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.fieldLabel}>FULL NAME</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Alex Mercer"
              placeholderTextColor={theme.textMuted}
              style={styles.input}
              autoCapitalize="words"
              returnKeyType="next"
            />

            <Text style={styles.fieldLabel}>PHONE</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="(555) 123-4567"
              placeholderTextColor={theme.textMuted}
              style={styles.input}
              keyboardType="phone-pad"
              returnKeyType="next"
            />

            <Text style={styles.fieldLabel}>EMAIL (ORDER UPDATES)</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={theme.textMuted}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
            />

            <Text style={styles.fieldLabel}>GUESTS</Text>
            <View style={styles.guestRow}>
              <Pressable
                onPress={() => setGuestCount((g) => Math.max(1, g - 1))}
                style={styles.guestBtn}
                accessibilityLabel="Decrease guests"
              >
                <Text style={styles.guestBtnText}>−</Text>
              </Pressable>
              <Text style={styles.guestNum}>{guestCount}</Text>
              <Pressable
                onPress={() => setGuestCount((g) => Math.min(99, g + 1))}
                style={styles.guestBtn}
                accessibilityLabel="Increase guests"
              >
                <Text style={styles.guestBtnText}>+</Text>
              </Pressable>
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable style={styles.cta} onPress={onContinue}>
              <Text style={styles.ctaText}>{existingProfile ? "SAVE DETAILS" : "CONTINUE TO MENU"}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bgBase },
  flex: { flex: 1 },
  scroll: { paddingBottom: 40, paddingHorizontal: 16, paddingTop: 6 },
  header: {
    backgroundColor: theme.bgPanel,
    borderRadius: theme.radiusCard,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    padding: 12,
    marginBottom: 10,
    ...pixelShadowLg
  },
  logoRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  logoText: { fontSize: 8, fontFamily: theme.fontDisplay, color: theme.textPrimary },
  betaBadge: {
    backgroundColor: theme.accentAmber,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: theme.borderColor,
    paddingHorizontal: 6,
    paddingVertical: 2
  },
  betaText: { fontSize: 7, fontFamily: theme.fontDisplay, color: "#fff" },
  title: {
    fontFamily: theme.fontDisplay,
    fontSize: 10,
    color: theme.textPrimary,
    marginBottom: 6,
    lineHeight: 16
  },
  subtitle: {
    fontFamily: theme.fontBody,
    fontSize: 11,
    color: theme.textSecondary,
    lineHeight: 15
  },
  heroCard: {
    backgroundColor: theme.bgCard,
    borderRadius: theme.radiusCard,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 10,
    alignItems: "center",
    ...pixelShadowLg
  },
  imageFrame: {
    width: "78%",
    maxWidth: 200,
    height: 168,
    alignSelf: "center",
    backgroundColor: theme.bgPanel,
    borderRadius: theme.radiusCard,
    borderWidth: 2,
    borderColor: theme.borderColor,
    overflow: "hidden",
    ...pixelShadowSm
  },
  heroCaption: {
    marginTop: 10,
    fontFamily: theme.fontDisplay,
    fontSize: 7,
    color: theme.textSecondary,
    textAlign: "center",
    alignSelf: "center",
    width: "100%"
  },
  heroHint: {
    marginTop: 6,
    fontFamily: theme.fontBody,
    fontSize: 11,
    color: theme.textMuted,
    lineHeight: 15,
    textAlign: "center",
    alignSelf: "center",
    maxWidth: 280,
    paddingHorizontal: 4
  },
  formCard: {
    backgroundColor: theme.bgCard,
    borderRadius: theme.radiusCard,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    padding: 12,
    ...pixelShadowLg
  },
  fieldLabel: {
    fontFamily: theme.fontDisplay,
    fontSize: 7,
    color: theme.textSecondary,
    marginBottom: 4,
    marginTop: 2
  },
  input: {
    fontFamily: theme.fontBody,
    fontSize: 14,
    color: theme.textPrimary,
    backgroundColor: theme.bgPanel,
    borderWidth: 2,
    borderColor: theme.borderColor,
    borderRadius: theme.radiusButton,
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginBottom: 6,
    ...pixelShadowSm
  },
  guestRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    marginVertical: 6,
    marginBottom: 8
  },
  guestBtn: {
    width: 40,
    height: 40,
    borderRadius: theme.radiusButton,
    backgroundColor: theme.bgPanel,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    alignItems: "center",
    justifyContent: "center",
    ...pixelShadowSm
  },
  guestBtnText: { fontFamily: theme.fontDisplay, fontSize: 14, color: theme.textPrimary },
  guestNum: {
    minWidth: 48,
    textAlign: "center",
    fontFamily: theme.fontDisplay,
    fontSize: 14,
    color: theme.textPrimary
  },
  error: {
    fontFamily: theme.fontBody,
    fontSize: 12,
    color: theme.accentRed,
    marginBottom: 10,
    textAlign: "center"
  },
  cta: {
    marginTop: 4,
    backgroundColor: theme.accentAmber,
    borderRadius: theme.radiusButton,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    paddingVertical: 12,
    alignItems: "center",
    ...pixelShadowLg
  },
  ctaText: { fontFamily: theme.fontDisplay, fontSize: 9, color: theme.textOnAccent }
});

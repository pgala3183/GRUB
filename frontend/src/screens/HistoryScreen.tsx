import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { api } from "../services/api";
import type { OrderHistoryEntry } from "../types";
import { pixelShadowLg, pixelShadowSm, theme } from "../constants/theme";

export function HistoryScreen() {
  const navigation = useNavigation<any>();
  const [entries, setEntries] = useState<OrderHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        setLoading(true);
        setError(null);
        try {
          const res = await api.get<OrderHistoryEntry[]>("/order/history");
          if (!cancelled) setEntries(Array.isArray(res.data) ? res.data : []);
        } catch {
          if (!cancelled) setError("Could not load history.");
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [])
  );

  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.header}>ORDER HISTORY</Text>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.accentAmber} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.err}>{error}</Text>
        </View>
      ) : entries.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={{ fontSize: 40 }}>🧾</Text>
          <Text style={styles.title}>NO ORDERS YET</Text>
          <Text style={styles.subtitle}>Placed orders will show up here after you tap Place Order</Text>
          <Pressable onPress={() => navigation.navigate("Menu")} style={styles.cta}>
            <Text style={styles.ctaText}>BROWSE MENU</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
          {entries.map((row) => (
            <View key={row.receiptId} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.date}>{new Date(row.placedAt).toLocaleString()}</Text>
                <Text style={styles.total}>${Number(row.order.total).toFixed(2)}</Text>
              </View>
              <Text style={styles.receipt}>#{row.receiptId.slice(0, 8)}…</Text>
              {row.customer?.name ? <Text style={styles.guest}>{row.customer.name}</Text> : null}
              <Text style={styles.lines} numberOfLines={4}>
                {(row.order.items || [])
                  .map((i) => `${i.emoji} ${i.name}×${i.quantity}`)
                  .join(" · ")}
              </Text>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bgBase },
  header: {
    fontFamily: theme.fontDisplay,
    fontSize: 12,
    color: theme.textPrimary,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: theme.borderWidth,
    borderBottomColor: theme.borderColor,
    backgroundColor: theme.bgPanel
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  err: { fontFamily: theme.fontBody, color: theme.accentRed, textAlign: "center" },
  list: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: theme.bgCard,
    borderRadius: theme.radiusCard,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    padding: 14,
    marginBottom: 12,
    ...pixelShadowSm
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  date: { fontFamily: theme.fontBody, fontSize: 12, color: theme.textSecondary, flex: 1 },
  total: { fontFamily: theme.fontDisplay, fontSize: 10, color: theme.accentAmber },
  receipt: { fontFamily: theme.fontDisplay, fontSize: 7, color: theme.textMuted, marginBottom: 4 },
  guest: { fontFamily: theme.fontBody, fontSize: 12, color: theme.textPrimary, marginBottom: 6 },
  lines: { fontFamily: theme.fontBody, fontSize: 11, color: theme.textSecondary, lineHeight: 16 },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 24 },
  title: { fontFamily: theme.fontDisplay, fontSize: 11, color: theme.textPrimary, textAlign: "center" },
  subtitle: { fontFamily: theme.fontBody, fontSize: 13, color: theme.textSecondary, textAlign: "center" },
  cta: {
    backgroundColor: theme.accentAmber,
    borderRadius: theme.radiusButton,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: 8,
    ...pixelShadowLg
  },
  ctaText: { color: theme.textOnAccent, fontFamily: theme.fontDisplay, fontSize: 8 }
});

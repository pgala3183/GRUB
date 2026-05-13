import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { pixelShadowLg, pixelShadowSm, theme } from "../constants/theme";
import { useAppStore } from "../store/useAppStore";

export function OrderScreen() {
  const navigation = useNavigation<any>();
  const order = useAppStore((s) => s.order);
  const customerProfile = useAppStore((s) => s.customerProfile);
  const removeItem = useAppStore((s) => s.removeItem);
  const updateItem = useAppStore((s) => s.updateItem);
  const placeOrder = useAppStore((s) => s.placeOrder);

  const [submitting, setSubmitting] = useState(false);

  const partyLine =
    customerProfile != null
      ? `Table ${order.tableNumber} · ${customerProfile.guestCount} guest${customerProfile.guestCount === 1 ? "" : "s"} · Dine in`
      : `Table ${order.tableNumber} · Dine in`;

  const onPlaceOrder = async () => {
    if (!customerProfile?.email?.trim()) {
      Alert.alert("Email required", "Add your email under Edit Info on the menu so we can send a confirmation.", [
        { text: "Cancel", style: "cancel" },
        { text: "Edit info", onPress: () => navigation.navigate("CustomerDetails") }
      ]);
      return;
    }
    if (order.items.length === 0) return;
    const totalStr = order.total.toFixed(2);
    setSubmitting(true);
    try {
      const r = await placeOrder();
      if (!r.ok) {
        Alert.alert("Could not place order", r.error === "empty" ? "Your cart is empty." : r.error);
        return;
      }
      const emailPart = r.emailSent
        ? `A confirmation was sent to ${customerProfile.email.trim()}.`
        : r.emailSkipped
          ? "No email was on file."
          : r.emailError
            ? `Email was not sent (${r.emailError}). For dev: set SMTP_HOST and SMTP_FROM in backend/.env.`
            : "Confirmation email was not sent.";
      Alert.alert("Order placed!", `Total $${totalStr}.\n\n${emailPart}\n\nReceipt ${r.receiptId.slice(0, 8)}…`, [
        { text: "History", onPress: () => navigation.navigate("History") },
        { text: "Menu", style: "cancel", onPress: () => navigation.navigate("Menu") }
      ]);
    } catch {
      Alert.alert("Error", "Something went wrong. Check that the API is running.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.body}>
        <View style={styles.main}>
          <Text style={styles.title}>Your Order</Text>
          <Text style={styles.subtitle}>{partyLine}</Text>

          {order.items.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🛒</Text>
              <Text style={styles.emptyTitle}>Your order is empty</Text>
              <Text style={styles.emptySubtitle}>Browse the menu or use voice to start ordering</Text>
              <TouchableOpacity style={styles.browseCTA} onPress={() => navigation.navigate("Menu")}>
                <Text style={styles.browseCTAText}>Browse Menu</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
              {order.items.map((item) => (
                <View style={styles.itemCard} key={item.id}>
                  <View style={styles.itemTopRow}>
                    <View style={styles.itemLeft}>
                      <Text style={styles.itemEmoji}>{item.emoji}</Text>
                      <View style={styles.itemTextCol}>
                        <Text style={styles.itemName}>{item.name}</Text>
                        <Text style={styles.itemMods} numberOfLines={3}>
                          {item.selectedOptions.flatMap((g) => g.optionLabels).filter(Boolean).join(" · ")}
                        </Text>
                        {item.lineNote ? (
                          <Text style={styles.itemNote} numberOfLines={4}>
                            Note: {item.lineNote}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                    <Text style={styles.itemPrice}>${item.totalPrice.toFixed(2)}</Text>
                  </View>
                  <View style={styles.rowQty}>
                    <View style={styles.stepper}>
                      <Pressable
                        onPress={() => updateItem(item.id, { quantity: Math.max(1, item.quantity - 1) })}
                        style={styles.stepBtn}
                      >
                        <Text style={styles.stepTxt}>−</Text>
                      </Pressable>
                      <Text style={styles.stepQty}>{item.quantity}</Text>
                      <Pressable onPress={() => updateItem(item.id, { quantity: item.quantity + 1 })} style={styles.stepBtn}>
                        <Text style={styles.stepTxt}>+</Text>
                      </Pressable>
                    </View>
                  </View>
                  <View style={styles.itemActions}>
                    <TouchableOpacity
                      style={styles.editBtn}
                      onPress={() =>
                        navigation.navigate("Customize", {
                          itemId: item.menuItemId,
                          existingItemId: item.id,
                          prefillOptions: Object.fromEntries(item.selectedOptions.map((g) => [g.groupId, g.optionIds]))
                        })
                      }
                    >
                      <Text style={styles.editBtnText}>EDIT</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.removeBtn} onPress={() => removeItem(item.id)}>
                      <Text style={styles.removeBtnText}>REMOVE</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        {order.items.length > 0 && (
          <View style={styles.pricingCard}>
            <PriceRow label="Subtotal" value={`$${order.subtotal.toFixed(2)}`} />
            <PriceRow label="Tax (8.5%)" value={`$${order.tax.toFixed(2)}`} />
            <PriceRow label="Total" value={`$${order.total.toFixed(2)}`} strong />
            <Pressable
              style={[styles.placeBtn, submitting && { opacity: 0.65 }]}
              onPress={onPlaceOrder}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.placeText}>Place Order</Text>
              )}
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

function PriceRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
      <Text style={[styles.rowLabel, strong && { color: theme.textPrimary }]}>{label}</Text>
      <Text style={[styles.rowValue, strong && { color: theme.textPrimary }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bgBase },
  body: { flex: 1, padding: 18 },
  main: { flex: 1, minHeight: 0 },
  scroll: { flex: 1, marginTop: 14 },
  scrollContent: { paddingBottom: 12 },
  title: { fontFamily: theme.fontDisplay, fontSize: 14, color: theme.textPrimary },
  subtitle: { marginTop: 4, fontFamily: theme.fontBody, color: theme.textSecondary },
  itemCard: {
    backgroundColor: theme.bgCard,
    borderRadius: theme.radiusCard,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    padding: 14,
    marginBottom: 10,
    ...pixelShadowLg
  },
  itemTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10
  },
  itemLeft: { flexDirection: "row", gap: 10, flex: 1, alignItems: "flex-start" },
  itemTextCol: { flex: 1, minWidth: 0 },
  itemEmoji: { fontSize: 28, lineHeight: 34 },
  itemName: { fontFamily: theme.fontDisplay, fontSize: 9, color: theme.textPrimary, marginBottom: 4 },
  itemMods: { fontFamily: theme.fontBody, fontSize: 11, color: theme.textSecondary, lineHeight: 15 },
  itemNote: {
    marginTop: 8,
    fontFamily: theme.fontBody,
    fontSize: 11,
    color: theme.accentAmber,
    lineHeight: 16,
    fontStyle: "italic"
  },
  itemPrice: { fontFamily: theme.fontDisplay, fontSize: 9, color: theme.accentAmber },
  rowQty: { marginBottom: 10 },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderWidth: 2,
    borderColor: theme.borderColor,
    borderRadius: theme.radiusButton
  },
  stepBtn: { backgroundColor: theme.accentAmber, paddingHorizontal: 12, paddingVertical: 6 },
  stepTxt: { fontFamily: theme.fontDisplay, fontSize: 10, color: theme.textOnAccent },
  stepQty: {
    fontFamily: theme.fontDisplay,
    fontSize: 9,
    color: theme.textPrimary,
    minWidth: 28,
    textAlign: "center",
    backgroundColor: theme.bgCard
  },
  itemActions: { flexDirection: "row", gap: 8 },
  editBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: theme.radiusButton,
    backgroundColor: theme.accentAmber,
    borderWidth: 2,
    borderColor: theme.borderColor,
    alignItems: "center",
    ...pixelShadowSm
  },
  editBtnText: { fontFamily: theme.fontDisplay, fontSize: 7, color: theme.textOnAccent },
  removeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: theme.radiusButton,
    backgroundColor: theme.accentRed,
    borderWidth: 2,
    borderColor: theme.borderColor,
    alignItems: "center",
    ...pixelShadowSm
  },
  removeBtnText: { fontFamily: theme.fontDisplay, fontSize: 7, color: "#fff" },
  pricingCard: {
    marginTop: 12,
    backgroundColor: theme.bgPanel,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    borderRadius: theme.radiusCard,
    padding: 12,
    ...pixelShadowLg
  },
  rowLabel: { fontFamily: theme.fontBody, color: theme.textSecondary },
  rowValue: { fontFamily: theme.fontBody, color: theme.textSecondary },
  placeBtn: {
    marginTop: 10,
    backgroundColor: theme.accentGreen,
    borderRadius: theme.radiusButton,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    alignItems: "center",
    paddingVertical: 12,
    ...pixelShadowSm
  },
  placeText: { color: "#fff", fontFamily: theme.fontDisplay, fontSize: 9 },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 32 },
  emptyEmoji: { fontSize: 48, marginBottom: 8 },
  emptyTitle: { fontFamily: theme.fontDisplay, fontSize: 12, color: theme.textPrimary, textAlign: "center" },
  emptySubtitle: { fontFamily: theme.fontBody, fontSize: 13, color: theme.textSecondary, textAlign: "center", lineHeight: 20 },
  browseCTA: {
    backgroundColor: theme.accentAmber,
    borderRadius: theme.radiusButton,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 8,
    ...pixelShadowSm
  },
  browseCTAText: { color: theme.textOnAccent, fontFamily: theme.fontDisplay, fontSize: 8 }
});

import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import uuid from "react-native-uuid";
import { api } from "../services/api";
import { useAppStore } from "../store/useAppStore";
import { pixelShadow, pixelShadowLg, pixelShadowSm, theme } from "../constants/theme";

const MENU_URL = `${api.defaults.baseURL}/menu`;
const ORDER_URL = `${api.defaults.baseURL}/order`;

export default function CustomizeScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { itemId, prefillOptions, existingItemId } = route.params || {};
  const hydrateOrder = useAppStore((s) => s.hydrateOrder);

  const [menuItem, setMenuItem] = useState<any>(null);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    fetch(MENU_URL)
      .then((r) => r.json())
      .then((items) => {
        const item = items.find((m: any) => m.id === itemId);
        if (!item) return;
        setMenuItem(item);
        const defaults: Record<string, string[]> = {};
        item.optionGroups.forEach((g: any) => {
          if (prefillOptions?.[g.id]) defaults[g.id] = prefillOptions[g.id];
          else if (g.required && g.type === "single") defaults[g.id] = [g.options[0].id];
          else defaults[g.id] = [];
        });
        setSelections(defaults);
      });
  }, [itemId]);

  const toggle = (groupId: string, optionId: string, type: string) => {
    setSelections((prev) => {
      if (type === "single") return { ...prev, [groupId]: [optionId] };
      const cur = prev[groupId] || [];
      return {
        ...prev,
        [groupId]: cur.includes(optionId) ? cur.filter((id) => id !== optionId) : [...cur, optionId]
      };
    });
  };

  const totalPrice = () => {
    if (!menuItem) return 0;
    let price = menuItem.basePrice;
    menuItem.optionGroups.forEach((g: any) => {
      (selections[g.id] || []).forEach((oid: string) => {
        const opt = g.options.find((o: any) => o.id === oid);
        if (opt) price += opt.priceModifier;
      });
    });
    return price * quantity;
  };

  const handleAdd = async () => {
    if (!menuItem) return;
    const selectedOptions = menuItem.optionGroups
      .map((g: any) => {
        const ids = selections[g.id] || [];
        return {
          groupId: g.id,
          groupLabel: g.label,
          optionIds: ids,
          optionLabels: ids.map((id: string) => g.options.find((o: any) => o.id === id)?.label || "")
        };
      })
      .filter((g: any) => g.optionIds.length > 0);

    const unitPrice = totalPrice() / quantity;
    const orderItem = {
      id: existingItemId ? String(existingItemId) : String(uuid.v4()),
      menuItemId: menuItem.id,
      name: menuItem.name,
      emoji: menuItem.emoji,
      selectedOptions,
      quantity,
      unitPrice,
      totalPrice: totalPrice()
    };

    if (existingItemId) {
      await fetch(`${ORDER_URL}/${existingItemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderItem)
      });
    } else {
      await fetch(ORDER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderItem)
      });
    }
    await hydrateOrder();
    navigation.navigate("Root", { screen: "Order" });
  };

  if (!menuItem)
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backChevron}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={2}>
          BUILD {menuItem.name.toUpperCase()}
        </Text>
      </View>

      <View style={styles.heroCard}>
        <Text style={styles.heroEmoji}>{menuItem.emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroName}>{menuItem.name.toUpperCase()}</Text>
          <Text style={styles.heroSub}>Customize every layer</Text>
          <Text style={styles.heroPrice}>
            ${menuItem.basePrice.toFixed(2)}
            <Text style={styles.heroAddon}> + add-ons</Text>
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollPad}>
        {menuItem.optionGroups.map((group: any) => (
          <View key={group.id} style={styles.section}>
            <Text style={styles.sectionLabel}>
              {String(group.label).toUpperCase()}
              {group.required ? "" : " (OPTIONAL)"}
            </Text>
            <View style={styles.chipRow}>
              {group.options.map((opt: any) => {
                const selected = (selections[group.id] || []).includes(opt.id);
                const isMulti = group.type === "multi";
                return (
                  <TouchableOpacity
                    key={opt.id}
                    onPress={() => toggle(group.id, opt.id, group.type)}
                    style={[
                      styles.chip,
                      selected ? (isMulti ? styles.chipMultiOn : styles.chipSingleOn) : styles.chipOff
                    ]}
                  >
                    <Text style={[styles.chipText, selected ? styles.chipTextOn : styles.chipTextOff]}>
                      {opt.label.toUpperCase()}
                      {opt.priceModifier > 0 ? ` +$${opt.priceModifier.toFixed(2)}` : ""}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.qtyRow}>
          <TouchableOpacity onPress={() => setQuantity((q) => Math.max(1, q - 1))}>
            <Text style={styles.qtyOp}>−</Text>
          </TouchableOpacity>
          <Text style={styles.qtyNum}>{quantity}</Text>
          <TouchableOpacity onPress={() => setQuantity((q) => q + 1)}>
            <Text style={styles.qtyOp}>+</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
          <Text style={styles.addBtnText}>ADD · ${totalPrice().toFixed(2)}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bgBase },
  loading: { flex: 1, backgroundColor: theme.bgBase, alignItems: "center", justifyContent: "center" },
  loadingText: { color: theme.textSecondary, fontFamily: theme.fontBody, fontSize: 13 },
  header: {
    backgroundColor: theme.bgPanel,
    borderBottomWidth: theme.borderWidth,
    borderBottomColor: theme.borderColor,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: theme.radiusCard,
    backgroundColor: theme.bgCard,
    borderWidth: 2,
    borderColor: theme.borderColor,
    alignItems: "center",
    justifyContent: "center",
    ...pixelShadowSm
  },
  backChevron: { color: theme.textPrimary, fontSize: 22, lineHeight: 26, marginTop: -2 },
  headerTitle: { fontFamily: theme.fontDisplay, fontSize: 9, color: theme.textPrimary, flex: 1, lineHeight: 14 },
  heroCard: {
    margin: 16,
    backgroundColor: theme.bgCard,
    borderRadius: theme.radiusCard,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    padding: 16,
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
    ...pixelShadowLg
  },
  heroEmoji: { fontSize: 44 },
  heroName: { fontFamily: theme.fontDisplay, fontSize: 9, color: theme.textPrimary, marginBottom: 4 },
  heroSub: { fontFamily: theme.fontBody, fontSize: 11, color: theme.textSecondary, marginTop: 2 },
  heroPrice: { fontFamily: theme.fontDisplay, fontSize: 9, color: theme.accentAmber, marginTop: 6 },
  heroAddon: { fontFamily: theme.fontBody, fontSize: 11, color: theme.textMuted },
  scrollPad: { paddingBottom: 120, paddingTop: 4 },
  section: { paddingHorizontal: 20, marginBottom: 20 },
  sectionLabel: {
    fontFamily: theme.fontDisplay,
    fontSize: 7,
    color: theme.textSecondary,
    marginBottom: 10,
    letterSpacing: 0.5
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: theme.radiusChip, borderWidth: 2 },
  chipSingleOn: { backgroundColor: theme.accentAmber, borderColor: theme.borderColor },
  chipMultiOn: { backgroundColor: theme.accentGreen, borderColor: theme.borderColor },
  chipOff: { backgroundColor: theme.bgCard, borderColor: theme.borderColor, ...pixelShadowSm },
  chipText: { fontFamily: theme.fontDisplay, fontSize: 7 },
  chipTextOn: { color: "#fff" },
  chipTextOff: { color: theme.textPrimary },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.bgPanel,
    borderTopWidth: theme.borderWidth,
    borderTopColor: theme.borderColor,
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingBottom: 28,
    flexDirection: "row",
    gap: 12,
    alignItems: "center"
  },
  qtyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: theme.bgCard,
    borderRadius: theme.radiusButton,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: theme.borderColor,
    ...pixelShadowSm
  },
  qtyOp: { color: theme.accentAmber, fontSize: 18, fontFamily: theme.fontDisplay, lineHeight: 20 },
  qtyNum: { color: theme.textPrimary, fontSize: 13, fontFamily: theme.fontBody, minWidth: 20, textAlign: "center" },
  addBtn: {
    flex: 1,
    backgroundColor: theme.accentGreen,
    borderRadius: theme.radiusButton,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    padding: 13,
    alignItems: "center",
    ...pixelShadow
  },
  addBtnText: { fontFamily: theme.fontDisplay, fontSize: 9, color: "#fff" }
});

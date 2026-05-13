import React, { useEffect, useMemo, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HostEmblem } from "../components/HostEmblem";
import { MenuCard } from "../components/MenuCard";
import { pixelShadowLg, theme } from "../constants/theme";
import { useAppStore } from "../store/useAppStore";
import { MenuCategory } from "../types";

const categories: Array<{ label: string; value: "all" | MenuCategory }> = [
  { label: "All", value: "all" },
  { label: "Sandwiches", value: "sandwich" },
  { label: "Burgers", value: "burger" },
  { label: "Salads", value: "salad" },
  { label: "Sides", value: "sides" },
  { label: "Drinks", value: "drinks" }
];

function pillStyle(active: boolean) {
  return {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radiusPill,
    backgroundColor: active ? theme.accentAmber : theme.bgCard,
    borderWidth: 2,
    borderColor: theme.borderColor,
    shadowColor: active ? "transparent" : theme.shadowColor,
    shadowOffset: active ? { width: 0, height: 0 } : { width: 2, height: 2 },
    shadowOpacity: active ? 0 : 1,
    shadowRadius: 0,
    elevation: active ? 0 : 3
  };
}

function pillTextStyle(active: boolean) {
  return {
    fontFamily: theme.fontDisplay,
    fontSize: 7,
    color: active ? "#fff" : theme.textPrimary
  };
}

export function MenuScreen() {
  const navigation = useNavigation<any>();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const [category, setCategory] = useState<"all" | MenuCategory>("all");
  const menuItems = useAppStore((s) => s.menuItems);
  const customerProfile = useAppStore((s) => s.customerProfile);
  const hydrateMenu = useAppStore((s) => s.hydrateMenu);
  const hydrateOrder = useAppStore((s) => s.hydrateOrder);

  const bottomInset = Math.max(tabBarHeight, 52) + Math.max(insets.bottom, 4);
  const fabBottom = bottomInset + 10;
  const listPaddingBottom = fabBottom + 68;

  const firstName = customerProfile?.name?.trim()?.split(/\s+/)[0] || "Guest";

  useEffect(() => {
    hydrateMenu();
    hydrateOrder();
  }, [hydrateMenu, hydrateOrder]);

  const filtered = useMemo(
    () => (category === "all" ? menuItems : menuItems.filter((item) => item.category === category)),
    [menuItems, category]
  );

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.logoRow}>
            <Text style={styles.logoText}>🍽 GRUB</Text>
            <View style={styles.betaBadge}>
              <Text style={styles.betaText}>BETA</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <Pressable onPress={() => navigation.navigate("CustomerDetails")} style={styles.editInfoBtn}>
              <Text style={styles.editInfoText}>EDIT INFO</Text>
            </Pressable>
            <View style={styles.tableBadge}>
              <Text style={styles.tableText}>TABLE 12</Text>
            </View>
          </View>
        </View>
        <Text style={styles.greeting}>Good evening, {firstName}</Text>
        <Text style={styles.headline}>
          WHAT ARE YOU <Text style={{ color: theme.accentAmber }}>CRAVING?</Text>
        </Text>
      </View>

      <View style={styles.pillStrip}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.pillScroll}
          contentContainerStyle={styles.pillRow}
        >
          {categories.map((cat) => {
            const selected = category === cat.value;
            return (
              <Pressable
                key={cat.value}
                style={[pillStyle(selected)]}
                onPress={() => setCategory(cat.value)}
              >
                <Text numberOfLines={1} style={pillTextStyle(selected)}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={[styles.listContent, { paddingBottom: listPaddingBottom }]}
      >
        {filtered.map((item) => (
          <MenuCard key={item.id} item={item} onCustomize={(itemId) => navigation.navigate("Customize", { itemId })} />
        ))}
      </ScrollView>

      <Pressable
        style={[styles.fab, { bottom: fabBottom }]}
        onPress={() => navigation.navigate("Voice")}
        accessibilityLabel="Open voice order"
      >
        <HostEmblem variant="fab" />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bgBase },
  header: {
    backgroundColor: theme.bgPanel,
    borderBottomWidth: theme.borderWidth,
    borderBottomColor: theme.borderColor,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 4,
    borderTopColor: "#F5E6C8"
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10
  },
  headerRight: { alignItems: "flex-end", gap: 6 },
  editInfoBtn: {
    backgroundColor: theme.bgCard,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: theme.borderColor,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  editInfoText: { fontFamily: theme.fontDisplay, fontSize: 6, color: theme.textPrimary },
  logoRow: { flexDirection: "row", alignItems: "center", gap: 8 },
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
  tableBadge: {
    backgroundColor: theme.bgCard,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: theme.borderColor,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  tableText: { fontSize: 7, fontFamily: theme.fontDisplay, color: theme.textPrimary },
  greeting: {
    fontFamily: theme.fontBody,
    fontSize: 12,
    color: theme.textSecondary,
    marginBottom: 2
  },
  headline: {
    fontFamily: theme.fontDisplay,
    fontSize: 12,
    color: theme.textPrimary,
    lineHeight: 20
  },
  pillStrip: { marginTop: 12 },
  pillScroll: { width: "100%" },
  pillRow: {
    flexDirection: "row",
    alignItems: "center",
    flexGrow: 0,
    paddingLeft: 16,
    paddingRight: 100,
    gap: 8,
    minHeight: 44
  },
  list: { flex: 1, marginTop: 12 },
  listContent: { paddingHorizontal: 16 },
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: theme.accentAmber,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...pixelShadowLg
  }
});

import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { pixelShadowLg, pixelShadowSm, theme } from "../constants/theme";
import { MenuItem } from "../types";

interface MenuCardProps {
  item: MenuItem;
  onCustomize: (itemId: string) => void;
}

export function MenuCard({ item, onCustomize }: MenuCardProps) {
  return (
    <TouchableOpacity activeOpacity={0.92} style={styles.card} onPress={() => onCustomize(item.id)}>
      <View style={styles.iconBox}>
        <Text style={styles.iconEmoji}>{item.emoji}</Text>
      </View>

      <View style={styles.info}>
        <Text style={styles.name}>{item.name.toUpperCase()}</Text>
        <Text style={styles.desc}>{item.description}</Text>
        <View style={styles.footer}>
          <Text style={styles.price}>${item.basePrice.toFixed(2)}</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => onCustomize(item.id)} activeOpacity={0.85}>
            <Text style={styles.plusText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.bgCard,
    borderRadius: theme.radiusCard,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    padding: 12,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    marginBottom: 10,
    ...pixelShadowLg
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: theme.bgPanel,
    borderWidth: 2,
    borderColor: theme.borderColor,
    alignItems: "center",
    justifyContent: "center",
    ...pixelShadowSm
  },
  iconEmoji: { fontSize: 28 },
  info: { flex: 1 },
  name: {
    fontFamily: theme.fontDisplay,
    fontSize: 9,
    color: theme.textPrimary,
    marginBottom: 4
  },
  desc: {
    fontFamily: theme.fontBody,
    fontSize: 11,
    color: theme.textSecondary,
    marginBottom: 8,
    lineHeight: 15
  },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  price: {
    fontFamily: theme.fontDisplay,
    fontSize: 9,
    color: theme.accentAmber
  },
  addBtn: {
    width: 30,
    height: 30,
    borderRadius: 6,
    backgroundColor: theme.accentGreen,
    borderWidth: 2,
    borderColor: theme.borderColor,
    alignItems: "center",
    justifyContent: "center",
    ...pixelShadowSm
  },
  plusText: {
    color: "#fff",
    fontSize: 18,
    lineHeight: 20,
    fontFamily: theme.fontDisplay
  }
});

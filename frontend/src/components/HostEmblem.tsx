import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { pixelShadowSm, theme } from "../constants/theme";

/** Theme-native mark (no raster art): fork & knife in a chunky badge, or plain icon for tight slots. */
export type HostEmblemVariant = "hero" | "orb" | "fab";

export function HostEmblem({ variant }: { variant: HostEmblemVariant }) {
  if (variant === "fab") {
    return (
      <Ionicons
        name="restaurant"
        size={30}
        color={theme.textOnAccent}
        accessibilityLabel="Open voice order"
      />
    );
  }

  if (variant === "orb") {
    return <Ionicons name="restaurant" size={52} color={theme.accentAmber} accessibilityLabel="Voice order" />;
  }

  return (
    <View style={styles.heroWrap}>
      <View style={styles.heroDisk}>
        <Ionicons name="restaurant" size={62} color={theme.accentAmber} accessibilityLabel="Grub emblem" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  heroDisk: {
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: theme.bgCard,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    alignItems: "center",
    justifyContent: "center",
    ...pixelShadowSm
  }
});

import type { ViewStyle } from "react-native";

/** Warm retro pixel-art arcade tokens (Duelo-inspired). */
export const theme = {
  bgBase: "#F2DEB8",
  bgCard: "#FFF8EC",
  bgPanel: "#E8CC9A",
  bgDark: "#3D2B1F",
  bgButton: "#F5A623",
  bgButtonGreen: "#5BBF5B",
  bgButtonRed: "#E05A4E",
  bgBadge: "#F5A623",

  borderColor: "#3D2B1F",
  borderWidth: 3,
  borderWidthHeavy: 4,

  textPrimary: "#3D2B1F",
  textSecondary: "#7A5C3A",
  textMuted: "#A8845A",
  textOnAccent: "#FFFFFF",
  textOnDark: "#F2DEB8",
  textAccent: "#D4820A",

  accentAmber: "#F5A623",
  accentGreen: "#5BBF5B",
  accentRed: "#E05A4E",
  accentBlue: "#5B9FBF",

  shadowColor: "#3D2B1F",
  shadowOffset: { width: 3, height: 3 } as const,
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: 4,

  radiusCard: 8,
  radiusButton: 6,
  radiusPill: 20,
  radiusChip: 6,

  fontDisplay: "PressStart2P_400Regular",
  fontBody: "DMSans_500Medium",
  fontMono: "DMSans_400Regular",

  // Aliases used by some screens
  structural: "#3D2B1F",
  parchment: "#F2DEB8",
  amber: "#F5A623"
};

export const pixelShadow: ViewStyle = {
  shadowColor: theme.shadowColor,
  shadowOffset: theme.shadowOffset,
  shadowOpacity: theme.shadowOpacity,
  shadowRadius: theme.shadowRadius,
  elevation: theme.elevation
};

export const pixelShadowLg: ViewStyle = {
  shadowColor: theme.shadowColor,
  shadowOffset: { width: 4, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: 5
};

export const pixelShadowSm: ViewStyle = {
  shadowColor: theme.shadowColor,
  shadowOffset: { width: 2, height: 2 },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: 3
};

export const colors = {
  backgroundPrimary: theme.bgBase,
  backgroundCard: theme.bgCard,
  backgroundRaised: theme.bgPanel,
  borderDefault: theme.borderColor,
  accent: theme.accentAmber,
  accentDim: theme.bgPanel,
  textPrimary: theme.textPrimary,
  textSecondary: theme.textSecondary,
  textMuted: theme.textMuted,
  textOnAccent: theme.textOnAccent,
  danger: theme.accentRed,
  dangerBg: theme.bgCard,
  success: theme.accentGreen,
  successBg: theme.bgCard
};

export const radius = {
  modal: theme.radiusCard,
  pill: theme.radiusPill,
  card: theme.radiusCard,
  button: theme.radiusButton,
  chip: theme.radiusChip
};

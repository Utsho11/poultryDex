export const tokens = {
  colors: {
    bg: "#FAF7F2",
    surface: "#FFFFFF",
    surfaceElevated: "#F4EFE6",
    brand: "#C7511F",
    brandDark: "#8B3A0E",
    secondary: "#4A7C59",
    amber: "#D9A441",
    rose: "#B23A2F",
    blue: "#3D6B8C",
    purple: "#C7511F",
    textMain: "#2D2A26",
    textMuted: "#6B655C",
    border: "#E8E2D8",
    text: "#2D2A26",

    // Semantic tokens
    white: "#FFFFFF",
    danger: "#B23A2F",
    dangerBg: "#FDF2F2",
    success: "#4A7C59",
    successBg: "#F0FDF4",
    warning: "#D9A441",
    warningBg: "#FEF8EC",
    info: "#3D6B8C",
    infoBg: "#EEF4F8",
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  radii: {
    sm: 8,
    md: 12,
    pill: 999,
  },
  typography: {
    sizes: {
      xs: 12,
      sm: 14,
      md: 16,
      lg: 20,
      xl: 28,
    },
    weights: {
      regular: "400" as const,
      medium: "500" as const,
      semibold: "600" as const,
      bold: "700" as const,
      extrabold: "800" as const,
    },
    tabularNums: ["tabular-nums"] as ("tabular-nums")[],
  },
  elevation: {
    flat: {
      borderWidth: 1,
      borderColor: "#E8E2D8",
    },
    raised: {
      borderWidth: 1,
      borderColor: "#E8E2D8",
      shadowColor: "#2D2A26",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 6,
      elevation: 2,
    },
  },
};

export default tokens;

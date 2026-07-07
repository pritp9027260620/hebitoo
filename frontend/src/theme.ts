export const colors = {
  surface: "#FFF7EF",
  onSurface: "#2D2A26",
  surfaceSecondary: "#FFFFFF",
  onSurfaceSecondary: "#2D2A26",
  surfaceTertiary: "#FFEADA",
  onSurfaceTertiary: "#A55220",
  surfaceInverse: "#2D2A26",
  onSurfaceInverse: "#FFFFFF",
  brand: "#FF8833",
  brandPrimary: "#FF6C11",
  onBrandPrimary: "#FFFFFF",
  brandSecondary: "#FFB822",
  onBrandSecondary: "#2D2A26",
  brandTertiary: "#FFE1B3",
  onBrandTertiary: "#994700",
  success: "#2ECA7F",
  onSuccess: "#FFFFFF",
  warning: "#FFB822",
  onWarning: "#2D2A26",
  error: "#FF5555",
  onError: "#FFFFFF",
  info: "#3BC9B6",
  onInfo: "#FFFFFF",
  border: "#EEDDCD",
  borderStrong: "#FFC099",
  divider: "#F2E5D9",
  muted: "#8A7A6B",
};

export const spacing = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48,
};

export const radius = { sm: 6, md: 12, lg: 20, pill: 999 };

export const shadow = {
  card: {
    shadowColor: "#2D2A26",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  soft: {
    shadowColor: "#2D2A26",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
};

export const type = {
  display: "System" as const, // Fredoka fallback → system rounded on iOS
  text: "System" as const,
};

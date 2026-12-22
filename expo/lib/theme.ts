import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// STOKMASTER: the stock-level ruler on every product row carries the color; gold marks only the main action.
// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#ffffff",
    foreground: "#141210",
    card: "#f4f4f5",
    cardForeground: "#141210",
    primary: "#8a6400",
    primaryForeground: "#ffffff",
    secondary: "#ebebec",
    secondaryForeground: "#141210",
    muted: "#ebebec",
    mutedForeground: "#5f5e5c",
    destructive: "#c62828",
    destructiveForeground: "#ffffff",
    border: "#e6e6e6",
    input: "#ebebec",
  },
  dark: {
    background: "#141210",
    foreground: "#f5f1ea",
    card: "#1f1c19",
    cardForeground: "#f5f1ea",
    primary: "#e3b341",
    primaryForeground: "#141210",
    secondary: "#2a2622",
    secondaryForeground: "#f5f1ea",
    muted: "#2a2622",
    mutedForeground: "#a8a299",
    destructive: "#ff6b5e",
    destructiveForeground: "#141210",
    border: "#35302a",
    input: "#2a2622",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

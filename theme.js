import { DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

export const LIGHT_COLORS = {
  background: '#FFFFFF',
  surface: '#F8FAFC',
  inputBackground: '#FFFFFF',
  accentSurface: '#EEF5FC',
  border: '#CBD5E1',
  inputBorder: '#374151',
  textPrimary: '#111827',
  textSecondary: '#374151',
  placeholder: '#4B5563',
  primary: '#0F4C81',
  primaryPressed: '#0A355C',
  primaryText: '#FFFFFF',
  secondaryBackground: '#FFFFFF',
  secondaryPressed: '#E6F0FA',
  secondaryText: '#0F4C81',
  danger: '#991B1B',
  dangerSurface: '#FEF2F2',
  dangerPressed: '#FEF2F2',
  warning: '#92400E',
  warningSurface: '#FFFBEB',
  disabledBackground: '#F3F4F6',
  disabledBorder: '#9CA3AF',
  disabledText: '#4B5563',
  devButtonBackground: '#FFFFFF',
  devButtonBorder: '#374151',
  devButtonPressed: '#F3F4F6',
  devButtonText: '#374151',
};

export const DARK_COLORS = {
  background: '#121212',
  surface: '#1E1E24',
  inputBackground: '#1E1E24',
  accentSurface: '#1E1E24',
  border: '#3A3A40',
  inputBorder: '#C9C9CE',
  textPrimary: '#F2F2F2',
  textSecondary: '#C9C9CE',
  placeholder: '#C9C9CE',
  primary: '#8AB4F8',
  primaryPressed: '#669DF6',
  primaryText: '#0B1220',
  secondaryBackground: '#1E1E24',
  secondaryPressed: '#2A2A32',
  secondaryText: '#8AB4F8',
  danger: '#FFB4AB',
  dangerSurface: '#2C1717',
  dangerPressed: '#2C1717',
  warning: '#FFD27D',
  warningSurface: '#2A2212',
  disabledBackground: '#1E1E24',
  disabledBorder: '#3A3A40',
  disabledText: '#C9C9CE',
  devButtonBackground: '#1E1E24',
  devButtonBorder: '#3A3A40',
  devButtonPressed: '#2A2A32',
  devButtonText: '#C9C9CE',
};

const ThemeContext = createContext({
  preference: 'system',
  setPreference: () => {},
  resolvedScheme: 'light',
  isDark: false,
  colors: LIGHT_COLORS,
  navigationTheme: DefaultTheme,
});

export function buildNavigationTheme(colors, isDark) {
  const base = isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    dark: isDark,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.surface,
      text: colors.textPrimary,
      border: colors.border,
      primary: colors.primary,
    },
  };
}

export function ThemeProvider({ preference = 'system', setPreference, children }) {
  const systemColorScheme = useColorScheme();
  const resolvedScheme =
    preference === 'light' || preference === 'dark'
      ? preference
      : systemColorScheme === 'dark'
        ? 'dark'
        : 'light';
  const isDark = resolvedScheme === 'dark';
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  const value = useMemo(
    () => ({
      preference,
      setPreference,
      resolvedScheme,
      isDark,
      colors,
      navigationTheme: buildNavigationTheme(colors, isDark),
    }),
    [preference, setPreference, resolvedScheme, isDark, colors]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

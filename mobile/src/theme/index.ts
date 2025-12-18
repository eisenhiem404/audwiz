import { MD3DarkTheme, MD3LightTheme, configureFonts } from 'react-native-paper';

const fontConfig = {
  fontFamily: 'System',
};

// Calm futuristic color palette
const colors = {
  // Primary - Deep space blue with cyan accent
  primary: '#00d4ff',
  primaryContainer: '#003544',
  onPrimary: '#001f28',
  onPrimaryContainer: '#b8eaff',
  
  // Secondary - Soft purple
  secondary: '#bb86fc',
  secondaryContainer: '#3700b3',
  onSecondary: '#1a0033',
  onSecondaryContainer: '#e8ddff',
  
  // Tertiary - Warm accent
  tertiary: '#ff7eb3',
  tertiaryContainer: '#5c1349',
  onTertiary: '#3d0027',
  onTertiaryContainer: '#ffd8e8',
  
  // Background - Deep space
  background: '#0a0a1a',
  onBackground: '#e6e1e5',
  surface: '#121225',
  onSurface: '#e6e1e5',
  surfaceVariant: '#1a1a35',
  onSurfaceVariant: '#cac4d0',
  
  // Status
  error: '#f2b8b5',
  errorContainer: '#8c1d18',
  onError: '#601410',
  onErrorContainer: '#f9dedc',
  
  success: '#4ade80',
  warning: '#fbbf24',
  
  // Outline
  outline: '#938f99',
  outlineVariant: '#49454f',
  
  // Surface levels
  elevation: {
    level0: 'transparent',
    level1: '#1a1a35',
    level2: '#22223d',
    level3: '#2a2a45',
    level4: '#32324d',
    level5: '#3a3a55',
  },
};

export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    ...colors,
  },
  fonts: configureFonts({ config: fontConfig }),
  roundness: 12,
};

export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#006684',
    primaryContainer: '#bfe8ff',
    onPrimary: '#ffffff',
    onPrimaryContainer: '#001f2a',
    secondary: '#6750a4',
    secondaryContainer: '#eaddff',
    background: '#f8f9ff',
    surface: '#ffffff',
    onSurface: '#1a1c1e',
    surfaceVariant: '#e7e0ec',
    onBackground: '#1a1c1e',
    outline: '#79747e',
    elevation: {
      level0: 'transparent',
      level1: '#f7f2f9',
      level2: '#f3edf6',
      level3: '#efe8f3',
      level4: '#ede6f1',
      level5: '#eae3ef',
    },
  },
  fonts: configureFonts({ config: fontConfig }),
  roundness: 12,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const typography = {
  displayLarge: {
    fontSize: 57,
    lineHeight: 64,
    fontWeight: '400' as const,
  },
  headlineLarge: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '400' as const,
  },
  headlineMedium: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '400' as const,
  },
  titleLarge: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '400' as const,
  },
  titleMedium: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500' as const,
  },
  bodyLarge: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as const,
  },
  bodyMedium: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400' as const,
  },
  labelLarge: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500' as const,
  },
};


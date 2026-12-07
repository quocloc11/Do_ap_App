// src/theme.js
// Bảng màu & style chung cho toàn app EV Charge Station
// File này là hằng số JS thuần - không có bất kỳ API nền tảng nào.

export var COLORS = {
  primary: '#0B6E4F',
  primaryDark: '#06402B',
  accent: '#FFB400',
  danger: '#D7263D',
  success: '#1FAA59',
  warning: '#F2A93B',
  background: '#F4F7F6',
  surface: '#FFFFFF',
  textPrimary: '#13262F',
  textSecondary: '#6B7B82',
  border: '#E1E8E6',
  dark: '#0B1F3A',
};

export var RADIUS = {
  sm: 8,
  md: 14,
  lg: 22,
  full: 999,
};

export var SHADOW = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.08,
  shadowRadius: 10,
  elevation: 3,
};

export var SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

// Main tab screens share the same reading width and horizontal gutters.
export const tabContent = {
  width: '100%',
  maxWidth: 740,
  alignSelf: 'center',
  paddingHorizontal: 16,
};

export const tabTitle = {
  fontSize: 26,
  fontWeight: '800',
  color: COLORS.textPrimary,
  marginBottom: 16,
};

export const simulatedVoltage = volts => Number.isFinite(volts) ? volts * 70.6 : null;

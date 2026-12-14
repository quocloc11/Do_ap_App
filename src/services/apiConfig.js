import { Platform } from 'react-native';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ||
  process.env.EXPO_PUBLIC_API_BASE_URL || (Platform.OS === 'web' ? '/api' : 'http://ev-charge.local:5000/api')).trim().replace(/\/+$/, '');

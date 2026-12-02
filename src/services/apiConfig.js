export const API_URL = (process.env.EXPO_PUBLIC_API_URL ||
  process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:5000/api').trim().replace(/\/+$/, '');

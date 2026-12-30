import { Platform } from 'react-native';

export const isWeb = Platform.OS === 'web';
const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);

function configuredApiUrl(value) {
  const url = value?.trim().replace(/\/+$/, '');
  if (!url || url.includes('\\')) return null;
  if (isWeb && url === '/api') return url;
  if (!/^https?:\/\//i.test(url)) return null;
  try {
    const parsed = new URL(url);
    if (!parsed.hostname || parsed.username || parsed.password || parsed.search || parsed.hash) return null;
    const pageHost = isWeb ? globalThis.location?.hostname : null;
    if (pageHost && !loopback.has(pageHost) && loopback.has(parsed.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

export const API_URL = configuredApiUrl(process.env.EXPO_PUBLIC_API_URL)
  ?? configuredApiUrl(process.env.EXPO_PUBLIC_API_BASE_URL)
  ?? (isWeb ? '/api' : 'https://backend-doan.vercel.app/api');

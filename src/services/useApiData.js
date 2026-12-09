import { AppState } from 'react-native';
import { useEffect, useState } from 'react';
import api, { apiError } from './api';

export function useApiData(path, scope = '', revision = 0, onUnauthorized, intervalMs = 10000) {
  const [result, setResult] = useState({ path: null, scope: '', data: null, error: '' });

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    let timer;
    let running = false;
    let quotaRetryAt = 0;
    const inForeground = () => AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
    async function refresh() {
      if (running || !inForeground()) return;
      running = true;
      let delay = intervalMs;
      try {
        const response = await api.get(path, { signal: controller.signal, ...(scope ? { headers: { Authorization: `Bearer ${scope}` } } : {}) });
        if (!controller.signal.aborted) {
          setResult({ path, scope, data: response.data.data, error: '' });
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error.response?.status === 401) onUnauthorized?.();
        if (error.response?.data?.code === 'FIRESTORE_RESOURCE_EXHAUSTED') {
          quotaRetryAt = Date.now() + 60000;
          delay = Math.max(intervalMs, 60000);
        }
        setResult(previous => ({
          path, scope, data: previous.path === path && previous.scope === scope ? previous.data : null,
          error: apiError(error),
        }));
      } finally {
        running = false;
        if (!controller.signal.aborted && inForeground() && intervalMs !== null) timer = setTimeout(refresh, delay);
      }
    }
    const subscription = AppState.addEventListener('change', state => {
      clearTimeout(timer);
      if (state !== 'active') return;
      if (quotaRetryAt > Date.now()) timer = setTimeout(refresh, quotaRetryAt - Date.now());
      else refresh();
    });
    refresh();
    return () => {
      subscription.remove();
      controller.abort();
      clearTimeout(timer);
    };
  }, [path, scope, revision, onUnauthorized, intervalMs]);

  return path && result.path === path && result.scope === scope ? result : { data: null, error: '' };
}

export function describeUpdate(value) {
  if (!value) return 'Chưa có thời điểm cập nhật';
  const date = new Date(value);
  return `${date.toLocaleString('vi-VN')}${Date.now() - date.getTime() > 60000 ? ' · Dữ liệu cũ (> 1 phút)' : ''}`;
}

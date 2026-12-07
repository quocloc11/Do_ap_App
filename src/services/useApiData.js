import { useEffect, useState } from 'react';
import api, { apiError } from './api';

export function useApiData(path, scope = '', revision = 0, onUnauthorized, intervalMs = 10000) {
  const [result, setResult] = useState({ path: null, scope: '', data: null, error: '' });

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    let timer;
    async function refresh() {
      try {
        const response = await api.get(path, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setResult({ path, scope, data: response.data.data, error: '' });
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error.response?.status === 401) onUnauthorized?.();
        setResult(previous => ({
          path, scope, data: previous.path === path && previous.scope === scope ? previous.data : null,
          error: apiError(error),
        }));
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, intervalMs);
      }
    }
    refresh();
    return () => {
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

import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import api, { apiError } from './api';

export const hasCoordinates = point => Number.isFinite(point?.latitude) && Math.abs(point.latitude) <= 90 &&
  Number.isFinite(point?.longitude) && Math.abs(point.longitude) <= 180;

export function distanceKm(from, to) {
  const radians = degrees => degrees * Math.PI / 180;
  const latitude = radians(to.latitude - from.latitude);
  const longitude = radians(to.longitude - from.longitude);
  const h = Math.sin(latitude / 2) ** 2 +
    Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(longitude / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export const formatKm = km => `${km.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} km`;

export function useStationNavigation(token) {
  const [position, setPosition] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [request, setRequest] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!request || !token) return;
    const controller = new AbortController();
    const { origin, destination } = request;
    api.post('/me/driving-route', { origin, destination }, {
      signal: controller.signal, headers: { Authorization: `Bearer ${token}` },
    }).then(response => {
      if (!controller.signal.aborted) setResult({ request, route: response.data.data });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ request, error: apiError(error) });
    });
    return () => controller.abort();
  }, [request, token]);

  async function locate() {
    setLocating(true);
    setLocationError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setLocationError('Cho phép truy cập vị trí để tìm trạm gần bạn.');
        return;
      }
      const { coords: { latitude, longitude } } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setPosition({ latitude, longitude });
      setRequest(null);
    } catch {
      setLocationError('Chưa lấy được vị trí. Hãy bật dịch vụ vị trí và thử lại.');
    } finally {
      setLocating(false);
    }
  }

  function showRoute(station) {
    if (!position || !hasCoordinates(station)) return;
    setRequest({
      stationId: station.id,
      origin: position,
      destination: { latitude: station.latitude, longitude: station.longitude },
    });
  }

  const current = request && request === result?.request ? result : null;
  return {
    position, locating, locationError, locate, showRoute, clearRoute: () => setRequest(null),
    route: current?.route, routeError: current?.error, routing: Boolean(request && !current),
    routeStationId: request?.stationId,
  };
}

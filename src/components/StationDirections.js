import React, { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import * as Location from 'expo-location';
import AppButton from './AppButton';

function distanceKm(from, to) {
  const radians = degrees => degrees * Math.PI / 180;
  const lat = radians(to.latitude - from.latitude);
  const lon = radians(to.longitude - from.longitude);
  const h = Math.sin(lat / 2) ** 2 +
    Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(lon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export default function StationDirections({ station }) {
  const [position, setPosition] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const hasPin = Number.isFinite(station.latitude) && Math.abs(station.latitude) <= 90 &&
    Number.isFinite(station.longitude) && Math.abs(station.longitude) <= 180;
  const destination = hasPin ? `${station.latitude},${station.longitude}` : station.address;

  async function locate() {
    setBusy(true);
    setMessage('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setMessage('Hãy cho phép truy cập vị trí trong cài đặt để xem khoảng cách.');
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setPosition(coords);
    } catch {
      setMessage('Chưa lấy được vị trí. Hãy bật vị trí và thử lại.');
    } finally {
      setBusy(false);
    }
  }

  async function openDirections() {
    const params = new URLSearchParams({ api: '1', destination, travelmode: 'driving' });
    if (position) params.set('origin', `${position.latitude},${position.longitude}`);
    try {
      await Linking.openURL(`https://www.google.com/maps/dir/?${params}`);
    } catch {
      setMessage('Chưa mở được Google Maps.');
    }
  }

  if (!destination) return <Text>Trạm chưa có địa chỉ để chỉ đường.</Text>;
  const km = position && hasPin ? distanceKm(position, station) : null;
  return <View style={{ gap: 8 }}>
    {km != null && <Text>Khoảng cách đường chim bay {km.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} km</Text>}
    {hasPin && <AppButton title={position ? 'Cập nhật vị trí của tôi' : 'Xem khoảng cách từ vị trí của tôi'}
      variant="outline" loading={busy} onPress={locate} />}
    <AppButton title="Chỉ đường bằng Google Maps" onPress={openDirections} />
    {message ? <Text accessibilityRole="alert">{message}</Text> : null}
  </View>;
}

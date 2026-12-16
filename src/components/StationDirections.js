import React from 'react';
import { Text, View } from 'react-native';
import AppButton from './AppButton';
import StationMap from './StationMap';
import { useApp } from '../context/AppContext';
import { distanceKm, formatKm, hasCoordinates, useStationNavigation } from '../services/stationNavigation';

export default function StationDirections({ station }) {
  const { token } = useApp();
  const { position, locate, locating, locationError, showRoute, route, routeError, routing } = useStationNavigation(token);
  if (!hasCoordinates(station)) return <Text>Trạm chưa có ghim vị trí trên bản đồ.</Text>;

  return <View style={{ gap: 8 }}>
    <View style={{ height: 320, overflow: 'hidden', borderRadius: 12 }}>
      <StationMap stations={[station]} position={position} selectedId={station.id} route={route?.coordinates} />
    </View>
    {route ? <Text>{formatKm(route.distanceM / 1000)} đường lái xe · khoảng {Math.max(1, Math.round(route.durationSec / 60))} phút</Text>
      : position ? <Text>{formatKm(distanceKm(position, station))} đường chim bay</Text> : null}
    <AppButton title="Vị trí của tôi" variant="outline" loading={locating} onPress={locate} />
    {position && <AppButton title="Xem đường lái xe" loading={routing} onPress={() => showRoute(station)} />}
    {locationError || routeError ? <Text accessibilityRole="alert">{locationError || routeError}</Text> : null}
  </View>;
}

import React, { useEffect, useRef, useState } from 'react';
import MapView, { Marker, Polyline } from 'react-native-maps';

export default function StationMap({ stations, onStationPress, position, route, selectedId }) {
  const map = useRef(null);
  const [ready, setReady] = useState(false);
  const coordinates = JSON.stringify(stations.map(({ id, latitude, longitude }) => ({ id, latitude, longitude })));

  useEffect(() => {
    const stationsOnMap = JSON.parse(coordinates);
    const selected = stationsOnMap.find(station => station.id === selectedId);
    const points = route ?? (position ? [position, ...(selected ? [selected] : [])] : stationsOnMap);
    if (ready && points.length === 1) {
      map.current?.animateToRegion({ ...points[0], latitudeDelta: 0.02, longitudeDelta: 0.02 });
    } else if (ready && points.length > 1) {
      map.current?.fitToCoordinates(points, { edgePadding: { top: 48, right: 48, bottom: 48, left: 48 } });
    }
  }, [coordinates, ready, route, position, selectedId]);

  return <MapView ref={map} style={{ flex: 1 }} onMapReady={() => setReady(true)}
    initialRegion={{ latitude: 10.8, longitude: 106.68, latitudeDelta: 0.12, longitudeDelta: 0.12 }}>
    {stations.map(station => <Marker key={station.id}
      coordinate={{ latitude: station.latitude, longitude: station.longitude }}
      title={station.name || station.id} pinColor={station.id === selectedId ? '#b45309' : station.status === 'active' ? '#08765c' : '#566679'}
      onPress={() => onStationPress?.(station.id)} />)}
    {position && <Marker coordinate={position} title="Vị trí của tôi" pinColor="#2563eb" />}
    {route && <Polyline coordinates={route} strokeColor="#2563eb" strokeWidth={5} />}
  </MapView>;
}

import React, { useEffect, useRef, useState } from 'react';
import MapView, { Marker } from 'react-native-maps';

export default function StationMap({ stations, onStationPress }) {
  const map = useRef(null);
  const [ready, setReady] = useState(false);
  const coordinates = JSON.stringify(stations.map(({ latitude, longitude }) => ({ latitude, longitude })));

  useEffect(() => {
    const points = JSON.parse(coordinates);
    if (ready && points.length === 1) {
      map.current?.animateToRegion({ ...points[0], latitudeDelta: 0.02, longitudeDelta: 0.02 });
    } else if (ready && points.length > 1) {
      map.current?.fitToCoordinates(points, { edgePadding: { top: 48, right: 48, bottom: 48, left: 48 } });
    }
  }, [coordinates, ready]);

  return <MapView ref={map} style={{ flex: 1 }} onMapReady={() => setReady(true)}
    initialRegion={{ latitude: 10.8, longitude: 106.68, latitudeDelta: 0.12, longitudeDelta: 0.12 }}>
    {stations.map(station => <Marker key={station.id}
      coordinate={{ latitude: station.latitude, longitude: station.longitude }}
      title={station.name || station.id} pinColor={station.status === 'active' ? '#08765c' : '#566679'}
      onPress={() => onStationPress(station.id)} />)}
  </MapView>;
}

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function StationMap({ stations, onStationPress, position, route, selectedId }) {
  const [tileUnavailable, setTileUnavailable] = useState(false);
  const container = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(null);
  const onPressRef = useRef(onStationPress);
  useEffect(() => { onPressRef.current = onStationPress; }, [onStationPress]);

  useEffect(() => {
    const map = L.map(container.current, { scrollWheelZoom: false }).setView([10.8, 106.68], 12);
    let hasTile = false;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).on('tileerror', () => {
      if (!hasTile) setTileUnavailable(true);
    }).on('tileload', () => {
      hasTile = true;
      setTileUnavailable(false);
    }).addTo(map);
    mapRef.current = map;
    markersRef.current = L.layerGroup().addTo(map);
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(container.current);
    return () => {
      resize.disconnect();
      map.remove();
    };
  }, []);

  const signature = JSON.stringify(stations.map(({ id, name, latitude, longitude, status }) => ({
    id, name, latitude, longitude, status,
  })));
  useEffect(() => {
    const markers = markersRef.current;
    const map = mapRef.current;
    const points = JSON.parse(signature);
    markers.clearLayers();
    for (const station of points) {
      const markerName = station.name || station.id;
      const pin = L.divIcon({
        className: 'ev-app-map-pin',
        iconSize: [34, 34], iconAnchor: [17, 17],
        html: `<span style="display:grid;place-items:center;background:${station.id === selectedId ? '#b45309' : station.status === 'active' ? '#08765c' : '#566679'};color:white;border:2px solid white;border-radius:50%;height:34px;font:700 23px system-ui;box-shadow:0 2px 6px #0005">ϟ</span>`,
      });
      const title = document.createElement('span');
      title.textContent = markerName;
      L.marker([station.latitude, station.longitude], { icon: pin, title: markerName, alt: markerName })
        .bindTooltip(title)
        .on('click', () => onPressRef.current?.(station.id))
        .addTo(markers);
    }
    if (position) L.circleMarker([position.latitude, position.longitude], {
      radius: 9, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1,
    }).bindTooltip('Vị trí của tôi').addTo(markers);
    const routePoints = route?.map(point => [point.latitude, point.longitude]);
    if (routePoints) L.polyline(routePoints, { color: '#2563eb', weight: 5 }).addTo(markers).bringToBack();
    const selected = points.find(station => station.id === selectedId);
    const focus = position ? [position, ...(selected ? [selected] : [])] : points;
    const bounds = routePoints ?? focus.map(point => [point.latitude, point.longitude]);
    if (bounds.length) map.fitBounds(bounds, { padding: [35, 35], maxZoom: 15 });
  }, [signature, selectedId, position, route]);

  return <div style={{ position: 'relative', flex: 1, minHeight: 300 }}>
    <div ref={container} aria-label="Bản đồ trạm sạc" style={{ width: '100%', height: '100%', minHeight: 300 }} />
    {tileUnavailable && <div role="status" style={{ position: 'absolute', zIndex: 500, pointerEvents: 'none',
      bottom: 24, left: 8, right: 8, borderRadius: 8, background: '#fffffff0', color: '#13262f', padding: 8, fontSize: 12 }}>
      Chưa tải được bản đồ nền. Bạn vẫn có thể chọn ghim hoặc mở danh sách trạm.
    </div>}
  </div>;
}

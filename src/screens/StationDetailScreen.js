// src/screens/StationDetailScreen.js
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { describeUpdate, useApiData } from '../services/useApiData';
import { useApp } from '../context/AppContext';
import Card from '../components/Card';
import { COLORS } from '../theme';

var STATUS_LABEL = {
  active: { text: 'Dang hoat dong', color: COLORS.success },
  Active: { text: 'Dang hoat dong', color: COLORS.success }, // Thêm dòng này để nhận diện chữ hoa từ Firestore
  maintenance: { text: 'Dang bao tri', color: COLORS.warning },
  Maintenance: { text: 'Dang bao tri', color: COLORS.warning },
  offline: { text: 'Ngoai tuyen', color: COLORS.danger },
};

export default function StationDetailScreen(props) {
  var route = props.route;
  var navigation = props.navigation;
  var stationId = route.params.stationId;

  var app = useApp();
  const focused = useIsFocused();
  const query = `?stationId=${encodeURIComponent(stationId)}`;
  const chargers = useApiData(focused ? '/chargers' + query : null);
  const sessions = useApiData(
    focused && app.token ? '/me/sessions' + query : null, app.token, 0, app.onUnauthorized, 4000
  );
  const activeSession = sessions.data?.find(session => ['active', 'charging'].includes(session.status));
  const activeSessionId = activeSession?.id;
  const activeChargerLabel = chargers.data?.find(charger => charger.id === activeSession?.chargerId)?.code;
  const openedSession = useRef(null);
  useEffect(() => {
    if (!focused || !activeSessionId || openedSession.current === activeSessionId) return;
    openedSession.current = activeSessionId;
    navigation.navigate('SessionMonitor', { sessionId: activeSessionId, chargerLabel: activeChargerLabel });
  }, [activeChargerLabel, activeSessionId, focused, navigation]);
  var stations = app.stations;

  var station = null;
  for (var i = 0; i < stations.length; i++) {
    if (stations[i].id === stationId) {
      station = stations[i];
      break;
    }
  }

  if (!station) {
    return (
      <View style={styles.center}>
        <Text>{app.stationsError || 'Không tìm thấy trạm sạc.'}</Text>
      </View>
    );
  }

  // Thêm giá trị mặc định (fallback) phòng hờ status không khớp
  var status = STATUS_LABEL[station.status] || {
    text: station.status || 'Khong ro',
    color: COLORS.textSecondary
  };
  function goBack() {
    navigation.goBack();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <TouchableOpacity style={styles.backBtn} onPress={goBack}>
        <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
      </TouchableOpacity>

      <View style={styles.iconHeader}>
        <View style={styles.iconCircle}>
          <Ionicons name="flash" size={32} color="#fff" />
        </View>
        <Text style={styles.title}>{station.name}</Text>
        <Text style={styles.address}>{station.address}</Text>
      </View>

      <Card style={styles.infoCard}>
        <View style={styles.row}>
          <View style={[styles.statusDot, { backgroundColor: status.color }]} />
          <Text style={[styles.statusText, { color: status.color }]}>{status.text}</Text>
        </View>

        <View style={styles.divider} />

        <InfoRow icon="speedometer-outline" label="Cong suat toi da" value={station.maxPowerKw == null ? '—' : station.maxPowerKw + ' kW'} />
        <InfoRow icon="cash-outline" label="Gia dien" value={station.pricePerKwh == null ? 'Chưa cập nhật' : station.pricePerKwh.toLocaleString('vi-VN') + ' đ/kWh'} />
        <InfoRow icon="git-branch-outline" label="Loai dau sac" value={station.connectorType || '—'} />
        {chargers.data?.length ? <InfoRow icon="layers-outline" label="Trụ sẵn sàng"
          value={chargers.data.filter(charger => charger.status === 'available' && !charger.offline && !charger.monitoringOnly).length + ' / ' + chargers.data.length} /> : null}
        <InfoRow icon="star-outline" label="Danh gia" value={station.rating == null ? '—' : station.rating + ' / 5'} />
      </Card>

      <Card style={styles.infoCard}>
        <Text style={styles.statusText}>Trụ sạc {chargers.data ? `(${chargers.data.length})` : ''}</Text>
        <Text>{describeUpdate(station.updatedAt)}</Text>
        {app.stationsError ? <Text accessibilityRole="alert">{app.stationsError}</Text> : null}
        {chargers.error ? <Text accessibilityRole="alert">{chargers.error}</Text> : null}
        {!chargers.data && !chargers.error ? <Text>Đang tải trụ sạc…</Text> : null}
        {chargers.data?.length === 0 ? <Text>Chưa có trụ đăng ký.</Text> : null}
        {chargers.data?.map(charger => (
          <View key={charger.id} style={{ marginTop: 10 }}>
            <Text>Trụ {charger.code || charger.id} · {charger.offline ? 'Mất kết nối thiết bị' : charger.status}</Text>
            <Text>Relay {charger.relayClosed == null ? 'chưa rõ' : charger.relayClosed ? 'đóng' : 'ngắt'}</Text>
            {charger.source === 'device' && !charger.offline ? <Text>{charger.voltage ?? '—'} V · {charger.current ?? '—'} A · {charger.temperature ?? '—'} °C</Text> : null}
            <Text>{charger.source === 'device' ? 'Dữ liệu thiết bị' : 'Chưa có dữ liệu đo từ thiết bị'}</Text>
            <Text>{describeUpdate(charger.updatedAt)}</Text>
          </View>
        ))}
      </Card>

      <Card style={styles.infoCard}>
        <Text style={styles.statusText}>Phiên sạc của tôi</Text>
        {sessions.error ? <Text accessibilityRole="alert">{sessions.error}</Text> : null}
        {!sessions.data && !sessions.error ? <Text>Đang tải phiên sạc…</Text> : null}
        {sessions.data?.length === 0 ? <Text>{station.deviceProtocol === 'v2'
          ? 'Quẹt thẻ đã liên kết tại trụ để bắt đầu. Màn hình sạc sẽ mở khi tìm thấy phiên của bạn.'
          : 'Trạm chưa bật tạo phiên bằng RFID qua backend.'}</Text> : null}
        {sessions.data?.map(session => (
          <TouchableOpacity
            key={session.id}
            accessibilityRole="button"
            style={{ paddingVertical: 8 }}
            onPress={() => navigation.navigate('SessionMonitor', {
              sessionId: session.id,
              chargerLabel: chargers.data?.find(charger => charger.id === session.chargerId)?.code,
            })}
          >
            <Text>{['active', 'charging'].includes(session.status) ? 'Theo dõi phiên sạc'
              : session.amountDue > 0 ? 'Mở hóa đơn và thanh toán' : 'Xem chi tiết phiên'}</Text>
            <Text>{describeUpdate(session.updatedAt)}</Text>
          </TouchableOpacity>
        ))}
      </Card>

      <Text style={styles.note}>
        {station.deviceProtocol === 'v2'
          ? 'Quẹt thẻ RFID tại trụ để bắt đầu. Theo dõi trong Phiên sạc của tôi.'
          : 'Trạm đang giám sát thiết bị. Hãy thao tác trực tiếp trên trụ.'}
      </Text>
    </ScrollView>
  );
}

function InfoRow(props) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={props.icon} size={18} color={COLORS.primary} style={styles.infoIcon} />
      <Text style={styles.infoLabel}>{props.label}</Text>
      <Text style={styles.infoValue}>{props.value}</Text>
    </View>
  );
}

var styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  backBtn: { width: 40, height: 40, marginBottom: 8 },
  iconHeader: { alignItems: 'center', marginTop: 8 },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  address: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, textAlign: 'center' },
  infoCard: { marginTop: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  statusText: { fontWeight: '700', fontSize: 14 },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  infoIcon: { width: 26 },
  infoLabel: { flex: 1, fontSize: 13, color: COLORS.textSecondary },
  infoValue: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  actionWrap: { marginTop: 24 },
  note: { fontSize: 12, color: COLORS.textSecondary, marginTop: 16, lineHeight: 18 },
});

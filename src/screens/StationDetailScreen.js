// src/screens/StationDetailScreen.js
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { describeUpdate, useApiData } from '../services/useApiData';
import { useApp } from '../context/AppContext';
import Card from '../components/Card';
import AppButton from '../components/AppButton';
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
    focused && app.token ? '/me/sessions' + query : null, app.token, 0, app.onUnauthorized
  );
  var stations = app.stations;
  var chargingSession = app.chargingSession;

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
  // Kiểm tra xem trạm có thực sự rỗi và khỏe mạnh không
  // Cho phép cả 'active' hoặc 'Active' đều được tính là trạm khỏe mạnh
  var isHealthy = station.status === 'active' || station.status === 'Active';
  var hasSlots = station.availableSlots > 0;
  var canCharge = isHealthy && hasSlots;

  // Xác định câu thông báo chi tiết khi trạm có vấn đề
  var disableReasonMessage = 'Tram hien khong kha dung';
  if (station.status === 'maintenance') {
    disableReasonMessage = 'Tram dang trong che do bao tri';
  } else if (station.status === 'damaged') {
    disableReasonMessage = 'Tram dang bi loi phan cung (Damaged)';
  } else if (station.status === 'overloaded' || station.availableSlots === 0) {
    disableReasonMessage = 'Tram dang bi qua tai / het cho';
  }
  var alreadyChargingHere =
    chargingSession && chargingSession.stationId === station.id && chargingSession.status === 'charging';

  function goBack() {
    navigation.goBack();
  }

  function goToCharging() {
    navigation.navigate('Charging');
  }

  function goToRfid() {
    navigation.navigate('RFID', { stationId: station.id });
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
        <InfoRow icon="cash-outline" label="Gia dien" value={station.pricePerKwh.toLocaleString('vi-VN') + 'd / kWh'} />
        <InfoRow icon="git-branch-outline" label="Loai dau sac" value={station.connectorType || '—'} />
        {station.deviceProtocol !== 'v2' && <InfoRow icon="layers-outline" label="Số chỗ theo hệ thống cũ" value={station.availableSlots + ' / ' + station.totalSlots} />}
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
        {sessions.data?.length === 0 ? <Text>Chưa có phiên sạc tại trạm.</Text> : null}
        {sessions.data?.map(session => (
          <TouchableOpacity
            key={session.id}
            accessibilityRole="button"
            style={{ paddingVertical: 8 }}
            onPress={() => navigation.navigate('SessionMonitor', { sessionId: session.id })}
          >
            <Text>Trụ {session.chargerId} · {session.status} · Xem phiên</Text>
            <Text>{describeUpdate(session.updatedAt)}</Text>
          </TouchableOpacity>
        ))}
      </Card>

      <View style={styles.actionWrap}>
        {station.deviceProtocol === 'v2' ? (
          <Text>Quẹt thẻ RFID tại trụ để bắt đầu. Theo dõi phiên trong mục Phiên sạc của tôi.</Text>
        ) : alreadyChargingHere ? (
          <AppButton title="Xem phien sac dang dien ra" onPress={goToCharging} />
        ) : (
          <AppButton
            title={canCharge ? 'Quét thẻ RFID để bắt đầu sạc' : disableReasonMessage}
            onPress={goToRfid}
            disabled={!canCharge}
            icon={<Ionicons name="card-outline" size={18} color="#fff" />}
          />
        )}
      </View>

      {station.deviceProtocol !== 'v2' && <Text style={styles.note}>
        * Sau khi quet the RFID, he thong tai tram se xac thuc xe va mo ro-le cap dien. Dong sac va dien ap se duoc
        giam sat lien tuc de tu dong ngat khi qua tai hoac sac day.
      </Text>}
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

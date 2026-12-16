// src/screens/StationDetailScreen.js
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { describeUpdate, useApiData } from '../services/useApiData';
import { useApp } from '../context/AppContext';
import StationDirections from '../components/StationDirections';
import Card from '../components/Card';
import { COLORS } from '../theme';

const states = { reserved: 'Đang giữ phiên', available: 'Sẵn sàng', charging: 'Đang sạc', maintenance: 'Bảo trì',
  offline: 'Chưa thấy tín hiệu mới', pending_setup: 'Chờ kích hoạt', faulted: 'Có lỗi', unknown: 'Chưa có dữ liệu' };
const sessionStates = { active: 'Đã xác thực thẻ', charging: 'Đang sạc', completed: 'Hoàn tất',
  stopped: 'Đã dừng', faulted: 'Dừng do lỗi', interrupted: 'Gián đoạn' };
const format = (value, unit, digits = 2) => Number.isFinite(value)
  ? `${value.toLocaleString('vi-VN', { maximumFractionDigits: digits })} ${unit}` : '—';
const ready = charger => charger.status === 'available' && !charger.offline && !charger.monitoringOnly;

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

  const items = chargers.data || [];
  const recent = [...(sessions.data || [])].sort((a, b) =>
    (b.endedAt || b.updatedAt || '').localeCompare(a.endedAt || a.updatedAt || ''));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.content}>
        <TouchableOpacity style={styles.back} accessibilityRole="button" onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={18} color={COLORS.primary} />
          <Text style={styles.backText}>Trạm sạc</Text>
        </TouchableOpacity>
        <View style={styles.hero}>
          <Ionicons name="flash-outline" size={28} color="#8de6bc" />
          <Text style={styles.title}>{station.name || 'Trạm sạc'}</Text>
          {station.address ? <Text style={styles.address}>{station.address}</Text> : null}
          <View style={styles.metrics}>
            <HeroMetric label="Đơn giá" value={format(station.pricePerKwh, '₫/kWh', 0)} />
            <HeroMetric label="Trụ sẵn sàng" value={chargers.data ? `${items.filter(ready).length} / ${items.length}` : '—'} />
          </View>
        </View>

        <Card style={styles.panel}>
          <Text style={styles.heading}>Vị trí và chỉ đường</Text>
          <StationDirections key={station.id} station={station} />
        </Card>
        <Text style={styles.item}>Cần ít nhất {(app.user?.minimumChargingBalanceVnd ?? 10000).toLocaleString('vi-VN')} ₫ trong ví để bắt đầu. Phí sạc tự động trừ khi phiên kết thúc.</Text>

        {station.billingScale > 1 && <Text style={[styles.item, styles.warning]}>
          Trạm thu phí theo điện năng quy đổi. Điện năng tính tiền bằng số đo ESP32 nhân {station.billingScale.toLocaleString('vi-VN')}.
          Kiểm tra đơn giá trước khi quẹt thẻ.
        </Text>}

        <Card style={styles.panel}>
          <Text style={styles.heading}>Trụ sạc tại đây</Text>
          {chargers.error ? <Text accessibilityRole="alert" style={styles.error}>{chargers.error}</Text> : null}
          {!chargers.data && !chargers.error ? <Text style={styles.muted}>Đang tải trụ sạc…</Text> : null}
          {chargers.data?.length === 0 ? <Text style={styles.muted}>Chưa có trụ đăng ký.</Text> : null}
          {items.map(charger => {
            const state = charger.status === 'pending_setup' ? 'pending_setup' : charger.offline ? 'offline' : charger.status;
            const hasReading = charger.source === 'device' && !charger.offline;
            return <View key={charger.id} style={styles.item}>
              <View style={styles.itemHeader}>
                <View style={styles.itemTitle}>
                  <Ionicons name="flash" size={18} color={COLORS.primary} />
                  <Text style={styles.strong}>{charger.code || charger.id}</Text>
                </View>
                <Text style={[styles.badge, (state === 'faulted' || state === 'offline') && styles.warning]}>
                  {charger.monitoringOnly && state === 'available' ? 'Đang giám sát' : states[state] || 'Chưa xác định'}
                </Text>
              </View>
              {hasReading ? <View style={styles.metrics}>
                <Reading label="Điện áp đo" value={format(charger.voltage, 'V', 3)} />
                {station.billingScale > 1 ? <Reading label="Điện áp mô phỏng" value={format(charger.simulatedVoltage, 'V', 1)} /> : null}
                <Reading label="Dòng điện" value={format(charger.current, 'A', 4)} />
                <Reading label="Công suất" value={format(charger.powerW, 'W', 3)} />
              </View> : null}
              {charger.lastSeenAt ? <Text style={styles.muted}>{describeUpdate(charger.lastSeenAt)}</Text> : null}
            </View>;
          })}
        </Card>

        <Card style={styles.panel}>
          <Text style={styles.heading}>Phiên sạc của tôi</Text>
          {sessions.error ? <Text accessibilityRole="alert" style={styles.error}>{sessions.error}</Text> : null}
          {!sessions.data && !sessions.error ? <Text style={styles.muted}>Đang tải phiên sạc…</Text> : null}
          {sessions.data?.length === 0 ? <Text style={styles.muted}>{station.deviceProtocol === 'v2'
            ? 'Quẹt thẻ đã liên kết tại trụ để bắt đầu.' : 'Trạm chưa bật phiên sạc qua RFID.'}</Text> : null}
          {recent.map(session => {
            const title = items.find(charger => charger.id === session.chargerId)?.code;
            return <TouchableOpacity key={session.id} accessibilityRole="button" style={[styles.item, styles.session]}
              onPress={() => navigation.navigate('SessionMonitor', { sessionId: session.id, chargerLabel: title })}>
              <Ionicons name={session.amountDue > 0 ? 'wallet-outline' : 'receipt-outline'} size={21} color={COLORS.primary} />
              <View style={styles.sessionInfo}>
                <Text style={styles.strong}>{session.amountDue > 0 ? 'Khoản từ phiên cũ' : sessionStates[session.status] || 'Chi tiết phiên'}</Text>
                <Text style={styles.muted}>{title ? title + ' · ' : ''}{session.endedAt
                  ? new Date(session.endedAt).toLocaleString('vi-VN') : describeUpdate(session.updatedAt)}</Text>
              </View>
              {Number.isFinite(session.cost) ? <Text style={styles.strong}>{format(session.cost, '₫', 0)}</Text> : null}
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>;
          })}
        </Card>
      </View>
    </ScrollView>
  );
}

function HeroMetric({ label, value }) {
  return <View style={styles.heroMetric}><Text style={styles.address}>{label}</Text><Text style={styles.heroValue}>{value}</Text></View>;
}

function Reading({ label, value }) {
  return <View style={styles.reading}><Text style={styles.muted}>{label}</Text><Text style={styles.strong}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16, paddingTop: 26, paddingBottom: 42 },
  content: { width: '100%', maxWidth: 740, alignSelf: 'center', gap: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, alignSelf: 'flex-start', paddingRight: 10 },
  backText: { fontWeight: '700', color: COLORS.primary },
  hero: { backgroundColor: COLORS.primaryDark, borderRadius: 24, padding: 22, gap: 9 },
  title: { fontSize: 29, fontWeight: '800', color: '#fff' },
  address: { color: '#d0e7de', fontSize: 13 },
  heroMetric: { flex: 1, borderRadius: 12, backgroundColor: '#ffffff16', padding: 11, gap: 4 },
  heroValue: { color: '#fff', fontSize: 16, fontWeight: '700' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  panel: { gap: 11 },
  heading: { fontWeight: '800', color: COLORS.textPrimary, fontSize: 20 },
  item: { padding: 11, borderRadius: 13, borderWidth: 1, borderColor: COLORS.border, gap: 9 },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  itemTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  strong: { fontWeight: '700', color: COLORS.textPrimary },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: '#e6f2ee', color: COLORS.primaryDark, fontSize: 12 },
  warning: { backgroundColor: '#f9e8e9', color: '#862939' },
  muted: { fontSize: 12, color: COLORS.textSecondary },
  reading: { flexGrow: 1, flexBasis: '42%', gap: 4, padding: 6, borderRadius: 8, backgroundColor: COLORS.background },
  error: { color: COLORS.danger },
  session: { flexDirection: 'row', alignItems: 'center' },
  sessionInfo: { flex: 1, gap: 4 },
});

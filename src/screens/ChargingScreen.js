// src/screens/ChargingScreen.js
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import ProgressRing from '../components/ProgressRing';
import Card from '../components/Card';
import AppButton from '../components/AppButton';
import { COLORS, RADIUS } from '../theme';

var TARGET_KWH = 6; // Gia dinh dung luong can sac de demo % truc quan

export default function ChargingScreen(props) {
  var navigation = props.navigation;
  var app = useApp();
  var chargingSession = app.chargingSession;
  var stopChargingSession = () => {
    app.stopChargingSession().catch(() => Alert.alert('Không thể xác nhận thanh toán', 'Vui lòng kiểm tra lịch sử giao dịch.'));
  };
  var clearChargingSession = app.clearChargingSession;

  useEffect(
    function () {
      if (chargingSession && chargingSession.status === 'overload_protect') {
        Alert.alert(
          'Canh bao qua tai!',
          'Phiên mô phỏng báo dòng điện vượt ngưỡng.',
          [
            {
              text: 'Da hieu',
              onPress: function () {
                stopChargingSession();
              },
            },
          ]
        );
      }
    },
    [chargingSession ? chargingSession.status : null]
  );

  function goHome() {
    navigation.navigate('MainTabs', { screen: 'HomeTab' });
  }

  function goHistory() {
    clearChargingSession();
    navigation.navigate('MainTabs', { screen: 'HistoryTab' });
  }

  function goHomeAndClear() {
    clearChargingSession();
    navigation.navigate('MainTabs', { screen: 'HomeTab' });
  }

  if (!chargingSession) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="flash-off-outline" size={48} color={COLORS.textSecondary} />
        <Text style={styles.emptyText}>Hien khong co phien sac nao</Text>
        <AppButton title="Tim tram sac" onPress={goHome} style={styles.emptyBtn} />
      </View>
    );
  }

  var percent = Math.min(100, (chargingSession.energyKwh / TARGET_KWH) * 100);
  var minutes = Math.floor(chargingSession.elapsedSec / 60);
  var seconds = chargingSession.elapsedSec % 60;
  // var estimatedCost = Math.round(chargingSession.energyKwh * chargingSession.pricePerKwh);

  // Kiểm tra giờ hiện tại có nằm trong khung giờ cao điểm hay không (Ví dụ: 09:30 - 11:30)
  var now = new Date();
  var currentHourMins = now.getHours() * 60 + now.getMinutes();

  // Giả sử giờ cao điểm cấu hình từ 09:30 (570 phút) đến 11:30 (690 phút)
  var isPeakTime = currentHourMins >= 570 && currentHourMins <= 690;

  // Áp dụng giá cao điểm (ví dụ nhân hệ số hoặc lấy giá cao điểm từ cấu hình trạm)
  var effectivePricePerKwh = isPeakTime ? (chargingSession.pricePerKwh * 1.3) : chargingSession.pricePerKwh;
  var estimatedCost = Math.round(chargingSession.energyKwh * effectivePricePerKwh);

  function handleStop() {
    Alert.alert('Dung sac', 'Ban co chac muon dung phien sac va thanh toan?', [
      { text: 'Huy', style: 'cancel' },
      {
        text: 'Dung & thanh toan',
        style: 'destructive',
        onPress: function () {
          stopChargingSession();
        },
      },
    ]);
  }

  if (chargingSession.status === 'completed') {
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.successCircle}>
          <Ionicons name="checkmark" size={40} color="#fff" />
        </View>
        <Text style={styles.completedTitle}>Sac hoan tat!</Text>
        <Text style={styles.completedSub}>Da tru {estimatedCost.toLocaleString('vi-VN')}d tu vi cua ban</Text>
        <View style={styles.completedActions}>
          <AppButton title="Xem hoa don" variant="outline" onPress={goHistory} style={styles.completedBtn} />
          <AppButton title="Ve trang chu" onPress={goHomeAndClear} style={styles.completedBtn} />
        </View>
      </View>
    );
  }

  if (chargingSession.status === 'payment_unconfirmed') {
    return (
      <View style={styles.emptyContainer}>
        <Text accessibilityRole="alert">Chưa xác nhận thanh toán. Vui lòng kiểm tra lịch sử giao dịch.</Text>
        <AppButton title="Xem lịch sử" variant="outline" onPress={goHistory} style={styles.emptyBtn} />
      </View>
    );
  }

  var isOverload = chargingSession.status === 'overload_protect';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <Text style={styles.stationName}>{chargingSession.stationName}</Text>
      <View style={styles.statusBadgeRow}>
        <View style={[styles.statusBadge, { backgroundColor: isOverload ? '#FDEAEA' : '#E8F5EE' }]}>
          <View style={[styles.pulseDot, { backgroundColor: isOverload ? COLORS.danger : COLORS.success }]} />
          <Text style={[styles.statusBadgeText, { color: isOverload ? COLORS.danger : COLORS.success }]}>
            {isOverload ? 'Mô phỏng · Quá tải' : 'Đang sạc · Mô phỏng'}
          </Text>
        </View>
      </View>

      <View style={styles.ringWrap}>
        <ProgressRing
          percent={percent}
          size={200}
          color={isOverload ? COLORS.danger : COLORS.primary}
          label="Dung luong da sac"
          sublabel={chargingSession.energyKwh.toFixed(2) + ' kWh'}
        />
      </View>

      <View style={styles.metricsGrid}>
        <MetricBox icon="flash-outline" label="Dong dien" value={chargingSession.current + ' A'} />
        <MetricBox icon="speedometer-outline" label="Dien ap" value={chargingSession.voltage + ' V'} />
        <MetricBox icon="flame-outline" label="Cong suat" value={chargingSession.power + ' kW'} />
        <MetricBox icon="thermometer-outline" label="Nhiet do" value={chargingSession.temperature + 'C'} />
      </View>

      <Card style={styles.summaryCard}>
        <Row label="Thoi gian sac" value={minutes + 'p ' + seconds + 's'} />
        <Row label="Don gia dien" value={chargingSession.pricePerKwh.toLocaleString('vi-VN') + 'd/kWh'} />
        <Row label="Chi phi tam tinh" value={estimatedCost.toLocaleString('vi-VN') + 'd'} highlight />
      </Card>

      <Text style={styles.protectNote}>
        Các chỉ số trên màn hình này là dữ liệu mô phỏng.
      </Text>

      <AppButton title="Dung sac" variant="danger" onPress={handleStop} style={styles.stopBtn} disabled={isOverload} />
    </ScrollView>
  );
}

function MetricBox(props) {
  return (
    <View style={styles.metricBox}>
      <Ionicons name={props.icon} size={20} color={COLORS.primary} />
      <Text style={styles.metricValue}>{props.value}</Text>
      <Text style={styles.metricLabel}>{props.label}</Text>
    </View>
  );
}

function Row(props) {
  var valueStyle = [styles.infoValue];
  if (props.highlight) valueStyle.push({ color: COLORS.primary, fontSize: 16 });
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{props.label}</Text>
      <Text style={valueStyle}>{props.value}</Text>
    </View>
  );
}

var styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 20, paddingTop: 56 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyText: { color: COLORS.textSecondary, marginTop: 12, fontSize: 14 },
  emptyBtn: { marginTop: 20 },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedTitle: { fontSize: 20, fontWeight: '800', color: COLORS.textPrimary, marginTop: 16 },
  completedSub: { fontSize: 14, color: COLORS.textSecondary, marginTop: 6 },
  completedActions: { flexDirection: 'row', marginTop: 24 },
  completedBtn: { marginHorizontal: 6 },
  stationName: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  statusBadgeRow: { alignItems: 'center', marginTop: 10 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 6, borderRadius: RADIUS.full },
  pulseDot: { width: 7, height: 7, borderRadius: 4, marginRight: 6 },
  statusBadgeText: { fontSize: 12, fontWeight: '700' },
  ringWrap: { alignItems: 'center', marginVertical: 24 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  metricBox: {
    width: '47%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  metricValue: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary, marginTop: 6 },
  metricLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  summaryCard: { marginTop: 4 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  infoLabel: { fontSize: 13, color: COLORS.textSecondary },
  infoValue: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  protectNote: { fontSize: 11, color: COLORS.textSecondary, marginTop: 16, lineHeight: 17, textAlign: 'center' },
  stopBtn: { marginTop: 20 },
});

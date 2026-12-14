import React, { useState } from 'react';
import api, { apiError } from '../services/api';
import { Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import AppButton from '../components/AppButton';
import { useApp } from '../context/AppContext';
import { describeUpdate, useApiData } from '../services/useApiData';
import { COLORS, RADIUS } from '../theme';

const format = (value, digits = 2) => Number.isFinite(value)
  ? value.toLocaleString('vi-VN', { maximumFractionDigits: digits }) : null;

function metric(value, unit, digits) {
  const display = format(value, digits);
  return display === null ? '—' : `${display} ${unit}`;
}

function energyLabel(kwh) {
  if (kwh > 0 && kwh < 0.001) return metric(kwh * 1000000, 'mWh', 6);
  return metric(kwh, 'kWh', 6);
}

function Metric({ label, value }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export default function SessionMonitorScreen({ route, navigation }) {
  const { sessionId, chargerLabel } = route.params;
  const { token, onUnauthorized, user } = useApp();
  const focused = useIsFocused();
  const path = focused && token ? `/me/sessions/${encodeURIComponent(sessionId)}` : null;
  const { data, error } = useApiData(path, token, 0, onUnauthorized, 3000);
  const [openingMomo, setOpeningMomo] = useState(false);
  const [momoError, setMomoError] = useState('');
  const [momoUrl, setMomoUrl] = useState('');

  async function openMomo() {
    setOpeningMomo(true);
    setMomoError('');
    try {
      if (momoUrl) {
        await Linking.openURL(momoUrl);
      } else {
        const response = await api.post(`/payment/momo/sessions/${encodeURIComponent(sessionId)}`);
        setMomoUrl(response.data.payUrl);
      }
    } catch (error) {
      setMomoError(apiError(error));
    } finally {
      setOpeningMomo(false);
    }
  }

  const receipt = data?.receipt;
  const active = ['active', 'charging'].includes(data?.status);
  const waiting = data?.status === 'active';
  const stale = active && (!data.updatedAt || Date.now() - Date.parse(data.updatedAt) > 30000);
  const live = active && !waiting && !stale;
  const elapsed = receipt?.elapsedSec ?? data?.elapsedSec;
  const duration = Number.isFinite(elapsed) ? `${Math.floor(elapsed / 60)} phút ${elapsed % 60} giây` : '—';
  const energy = receipt?.energyKwh ?? data?.energyKwh;
  const beforeRounding = receipt?.energyChargeBeforeRoundingVnd;
  const endedAt = receipt?.endedAt ?? data?.endedAt;
  const billingScale = receipt?.billingScale ?? data?.billingScale ?? 1;
  const billedEnergy = receipt?.billedEnergyKwh ?? data?.billedEnergyKwh ?? energy;
  const scaledPowerW = live && Number.isFinite(data.powerW) ? data.powerW * billingScale : null;
  const estimate = live && Number.isFinite(billedEnergy) && Number.isFinite(data.pricePerKwh)
    ? Math.round(billedEnergy * data.pricePerKwh) : null;
  const title = data?.reason === 'admin_interrupted_close' ? 'Phiên sạc gián đoạn' : receipt ? 'Hóa đơn phiên sạc' : waiting ? 'Đang chờ trụ bắt đầu' : active ? 'Phiên đang sạc' : 'Phiên sạc';
  const summary = data?.reason === 'admin_interrupted_close' ? 'Đã đối soát, không thu phí' : receipt
    ? receipt.paymentStatus === 'voided' ? 'Đã hủy khoản phải thu' : receipt.dueVnd > 0 ? 'Chờ thanh toán' : receipt.totalVnd === 0 ? 'Không phát sinh phí' : receipt.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Đã kết thúc'
    : stale ? 'Chưa nhận được cập nhật từ trụ' : waiting ? 'Đã xác thực thẻ' : live ? 'Đang nhận số đo từ trụ' : 'Đang theo dõi phiên';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scroll}>
      <View style={styles.content}>
        <AppButton title="Quay lại" variant="outline" onPress={() => navigation.goBack()} />
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {!data && !error ? <Text>Đang tải phiên sạc…</Text> : null}
        {data ? <>
          <View style={styles.hero}>
            <Ionicons name={receipt ? 'receipt-outline' : 'flash-outline'} size={28} color="#8de6bc" />
            <Text style={styles.heroTitle}>{title}</Text>
            <Text style={styles.heroLabel}>{chargerLabel || data.chargerId} · {summary}</Text>
            {receipt ? <Text style={styles.heroNumber}>{metric(receipt.dueVnd > 0 ? receipt.dueVnd : receipt.totalVnd, 'đ', 0)}</Text>
              : <Text style={styles.heroNumber}>{metric(live ? data.powerW : null, 'W', 3)}</Text>}
            <Text style={styles.heroLabel}>{receipt ? receipt.dueVnd > 0 ? 'Còn phải trả' : 'Tổng phí' : 'Công suất tức thời'}</Text>
          </View>

          {active && data.overloadTestRequested ? <Text accessibilityRole="alert" style={styles.notice}>
            Quản trị viên đang kiểm thử mô phỏng quá tải. Đang chờ thiết bị xác nhận dừng phiên.
          </Text> : null}
          {['overcurrent', 'meter_fault'].includes(data.reason) ? <Text accessibilityRole="alert" style={styles.notice}>
            {data.reason === 'overcurrent' ? 'Phiên đã dừng do quá dòng tại trụ.' : 'Phiên đã dừng do lỗi đọc công tơ tại trụ.'}
          </Text> : null}
          {data.reason === 'overload_test' ? <Text style={styles.notice}>
            Phiên đã dừng trong bài kiểm thử mô phỏng quá tải từ xa.
          </Text> : null}

          <View style={styles.card}>
            <Text style={styles.heading}>{receipt ? 'Tổng kết phiên' : 'Thông số sạc'}</Text>
            <View style={styles.grid}>
              <Metric label="Thời gian" value={duration} />
              <Metric label="Điện năng đo" value={energyLabel(energy)} />
              {billingScale > 1 ? <Metric label="Điện năng tính phí" value={energyLabel(billedEnergy)} /> : null}
              {billingScale > 1 && live ? <Metric label="Công suất quy đổi" value={metric(Number.isFinite(scaledPowerW) ? scaledPowerW / 1000 : null, 'kW', 3)} /> : null}
              {receipt ? <>
                <Metric label="Công suất trung bình" value={metric(receipt.averagePowerW, 'W', 3)} />
                <Metric label="Đơn giá" value={metric(receipt.pricePerKwh, 'đ/kWh', 0)} />
              </> : <>
                <Metric label="Điện áp đo" value={metric(live ? data.voltage : null, 'V', 3)} />
                {billingScale > 1 ? <Metric label="Điện áp mô phỏng" value={metric(live ? data.simulatedVoltage : null, 'V', 1)} /> : null}
                <Metric label="Dòng điện" value={metric(live ? data.current : null, 'A', 4)} />
                <Metric label="Mức pin" value="Chưa có dữ liệu từ xe" />
                <Metric label="Phí tạm tính" value={metric(estimate, 'đ', 0)} />
              </>}
            </View>
            {billingScale > 1 ? <Text style={styles.notice}>
              Hệ số tính phí ×{billingScale.toLocaleString('vi-VN')}. Hóa đơn được thu theo điện năng quy đổi.
            </Text> : null}
            <Text style={styles.label}>{endedAt
              ? 'Kết thúc lúc ' + new Date(endedAt).toLocaleString('vi-VN')
              : describeUpdate(data.updatedAt)}</Text>
          </View>

          {receipt ? <View style={styles.card}>
            <Text style={styles.heading}>Chi tiết thanh toán</Text>
            <View style={styles.grid}>
              <Metric label="Tổng phí" value={metric(receipt.totalVnd, 'đ', 0)} />
              <Metric label="Đã thu" value={metric(receipt.collectedVnd, 'đ', 0)} />
            </View>
            {Number.isFinite(beforeRounding) ? (
              <View style={styles.calculation}>
                <Text style={styles.label}>{billingScale > 1 ? 'Điện năng quy đổi × đơn giá' : 'Điện năng × đơn giá'}</Text>
                <Text style={styles.value}>{beforeRounding > 0 && beforeRounding < 0.000001 ? '< 0,000001 đ' : metric(beforeRounding, 'đ', 6)}</Text>
                {receipt.totalVnd === 0 ? <Text style={styles.label}>{beforeRounding > 0
                  ? 'Tiền điện làm tròn về 0 đồng. Bạn không có khoản cần thanh toán.'
                  : 'Phiên này không phát sinh điện năng tính phí.'}</Text> : null}
              </View>
            ) : null}
            {receipt.paymentStatus === 'voided' ? <Text style={styles.notice}>
              Đã hủy {metric(receipt.voidedVnd, 'đ', 0)} còn phải thu. Bạn không cần thanh toán phần này.
            </Text> : null}
            {receipt.paidAt && receipt.totalVnd > 0 ? <Text style={styles.label}>Đã xác nhận lúc {new Date(receipt.paidAt).toLocaleString('vi-VN')}</Text> : null}
            {data.payment ? <>
              <Text style={styles.method}>Chuyển khoản ngân hàng · VietQR</Text>
              <Image source={{ uri: data.payment.qrUrl }} accessibilityLabel="Mã VietQR thanh toán phiên sạc" style={styles.qr} />
              <Text selectable style={styles.label}>Nội dung chuyển khoản {data.payment.code}</Text>
            </> : receipt.dueVnd > 0 && !user?.momoEnabled ? <Text style={styles.label}>Phiên chưa có mã QR thanh toán.</Text> : null}
            {user?.momoEnabled && receipt.dueVnd >= 1000 ? <AppButton title={momoUrl ? 'Mở trang thanh toán MoMo' : 'Tạo yêu cầu thanh toán MoMo'}
              onPress={openMomo} loading={openingMomo} /> : null}
            {momoError ? <Text accessibilityRole="alert" style={styles.error}>{momoError}</Text> : null}
          </View> : null}
        </> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingTop: 48, paddingBottom: 40 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: 14 },
  hero: { backgroundColor: COLORS.primaryDark, borderRadius: RADIUS.lg, padding: 22, gap: 6 },
  heroTitle: { color: '#fff', fontSize: 25, fontWeight: '800' },
  heroLabel: { color: '#d0e7de', fontSize: 13 },
  heroNumber: { color: '#fff', fontSize: 36, fontWeight: '800', marginTop: 6 },
  card: { padding: 16, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, gap: 12 },
  heading: { color: COLORS.textPrimary, fontSize: 18, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { flexBasis: '47%', flexGrow: 1, padding: 10, borderRadius: RADIUS.md, backgroundColor: COLORS.background },
  label: { color: COLORS.textSecondary, fontSize: 13 },
  value: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '700', marginTop: 4 },
  method: { color: COLORS.primaryDark, fontSize: 15, fontWeight: '700' },
  calculation: { padding: 12, gap: 4, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md },
  qr: { width: 220, height: 220, alignSelf: 'center', backgroundColor: '#fff' },
  notice: { backgroundColor: '#fff3dc', color: '#704a13', borderRadius: RADIUS.md, padding: 12 },
  error: { color: COLORS.danger },
});

import { apiError } from '../services/api';
// src/screens/WalletScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Image, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import Card from '../components/Card';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import { COLORS, RADIUS, tabContent, tabTitle } from '../theme';

var QUICK_AMOUNTS = [50000, 100000, 200000, 500000];
var PAYMENT_METHODS = [
  { id: 'momo', label: 'Ví MoMo', icon: 'wallet-outline' },
  { id: 'bank', label: 'Chuyển khoản VietQR', icon: 'card-outline' },
];

export default function WalletScreen() {
  var app = useApp();
  var user = app.user;
  var topUp = app.topUp;
  const { topUpHistory } = app;

  var amountState = useState('');
  var amount = amountState[0];
  var setAmount = amountState[1];

  var methodState = useState('bank');
  var method = methodState[0];
  var setMethod = methodState[1];

  var loadingState = useState(false);
  var loading = loadingState[0];
  var setLoading = loadingState[1];

  const [topUpRequest, setTopUpRequest] = useState(null);
  const confirmation = topUpHistory.find(tx => tx.id === topUpRequest?.transactionId);
  const paymentConfirmed = confirmation?.status === 'success';

  const selectedMethod = user?.topUpMomoOnly ? 'momo' : user?.topUpBankOnly ? 'bank' : method;

  function handleTopUp() {
    var digitsOnly = amount.replace(/[^0-9]/g, '');
    var value = parseInt(digitsOnly, 10);
    if (!value || value < 10000) {
      Alert.alert('So tien khong hop le', 'Vui long nhap toi thieu 10.000d');
      return;
    }
    setLoading(true);
    setTopUpRequest(null);
    topUp(value, selectedMethod === 'momo' ? 'momo' : 'bank_qr')
      .then(request => {
        setTopUpRequest(request);
        setAmount('');
      })
      .catch(error => {
        Alert.alert('Không thể tạo yêu cầu nạp', apiError(error));
      })
      .finally(() => setLoading(false));
  }

  function selectQuickAmount(amt) {
    return function () {
      setAmount(String(amt));
    };
  }

  function selectMethod(id) {
    return function () {
      setMethod(id);
    };
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.content}>
      <Text style={styles.title}>Ví của tôi</Text>

      <Card style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Số dư khả dụng</Text>
        <Text style={styles.balanceValue}>{Number.isFinite(user?.wallet_balance) ? user.wallet_balance.toLocaleString('vi-VN') + ' ₫' : '—'}</Text>
        <Text>Số dư tối thiểu để bắt đầu sạc {(user?.minimumChargingBalanceVnd ?? 10000).toLocaleString('vi-VN')} ₫.</Text>
      </Card>

      {user?.topUpEnabled === true ? (
        <Card style={styles.topUpPanel}>
          <Text style={styles.sectionTitle}>Nạp tiền nhanh</Text>
          <View style={styles.quickRow}>
            {QUICK_AMOUNTS.map(function (amt) {
              return (
                <TouchableOpacity key={amt} style={styles.quickChip} onPress={selectQuickAmount(amt)}>
                  <Text style={styles.quickChipText}>{amt.toLocaleString('vi-VN')}d</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <AppInput
            label="Số tiền muốn nạp"
            value={amount}
            onChangeText={setAmount}
            placeholder="VD: 100000"
            keyboardType="numeric"
            icon="cash-outline"
          />

          <Text style={styles.sectionTitle}>Phương thức thanh toán</Text>
          <View style={styles.methodList}>
            {user?.topUpBankOnly ? <Text>Chuyển khoản bằng VietQR</Text> : user?.topUpMomoOnly ? <Text>Ví MoMo</Text> : PAYMENT_METHODS.map(function (m) {
              var isActive = selectedMethod === m.id;
              var rowStyle = [styles.methodRow];
              if (isActive) rowStyle.push(styles.methodRowActive);
              var textStyle = [styles.methodText];
              if (isActive) textStyle.push(styles.methodTextActive);

              return (
                <TouchableOpacity key={m.id} style={rowStyle} onPress={selectMethod(m.id)}>
                  <Ionicons name={m.icon} size={20} color={isActive ? COLORS.primary : COLORS.textSecondary} />
                  <Text style={textStyle}>{m.label}</Text>
                  {isActive ? (
                    <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} style={styles.methodCheck} />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>

          <AppButton title="Tạo yêu cầu nạp ví" onPress={handleTopUp} loading={loading} />

          {topUpRequest && !paymentConfirmed ? (
            <Card style={{ marginTop: 16 }}>
              {topUpRequest.payUrl ? <AppButton title="Mở trang thanh toán MoMo" onPress={() =>
                Linking.openURL(topUpRequest.payUrl).catch(() => Alert.alert('Không mở được trang thanh toán.'))} />
                : topUpRequest.qrCodeUrl ? <>
              <Text>Quét mã và giữ nguyên nội dung chuyển khoản</Text>
              <Image
                accessibilityLabel="Mã QR nạp ví"
                source={{ uri: topUpRequest.qrCodeUrl }}
                style={{ width: 220, height: 220, alignSelf: 'center' }}
              />
              <Text selectable>{topUpRequest.transferContent}</Text>
              </> : <Text>Yêu cầu nạp ví trong môi trường thử nghiệm.</Text>}
              <Text>{topUpRequest.amount.toLocaleString('vi-VN')} đ</Text>
              <Text>Số dư cập nhật sau khi hệ thống xác nhận giao dịch.</Text>
            </Card>
          ) : null}
        </Card>
      ) : user?.topUpEnabled === false ? (
        <Card style={styles.topUpPanel}>
          <Text style={styles.sectionTitle}>Nạp ví</Text>
          <Text>Kênh nạp tiền đang tạm ngưng. Bạn vẫn có thể sạc bằng số dư hiện có.</Text>
        </Card>
      ) : null}

      {paymentConfirmed ? <Card style={{ marginTop: 16 }}>
        <Text accessibilityRole="alert" style={{ color: COLORS.primary, fontWeight: '700' }}>
          Đã xác nhận nạp {topUpRequest.amount.toLocaleString('vi-VN')} ₫
        </Text>
      </Card> : null}
      <Text style={styles.sectionTitle}>Lịch sử nạp ví</Text>
      {app.historyError ? <Text accessibilityRole="alert">{app.historyError}</Text> : null}
      {!app.transactionsLoaded && !app.historyError ? <Text>Đang tải giao dịch…</Text> : null}
      {app.transactionsLoaded && !topUpHistory.length ? <Text style={styles.txDate}>Chưa có giao dịch nạp ví.</Text> : null}
      <View style={styles.txList}>
        {topUpHistory.map(tx => (
          <View key={tx.id} style={styles.txRow}>
            <View style={styles.txIconWrap}><Ionicons name="wallet-outline" size={16} color={COLORS.primary} /></View>
            <View style={styles.txInfo}>
              <Text style={styles.txName}>{tx.status === 'success' ? 'Đã xác nhận'
                : tx.status === 'pending' ? 'Chờ đối soát' : tx.status === 'failed' ? 'Thất bại' : 'Chưa xác định'}</Text>
              <Text style={styles.txDate}>{tx.date ? new Date(tx.date).toLocaleString('vi-VN') : 'Chưa có thời điểm'}</Text>
            </View>
            <Text style={styles.txCost}>{tx.status === 'success' ? '+' : ''}{tx.cost.toLocaleString('vi-VN')} ₫</Text>
          </View>
        ))}
      </View>
      </View>
    </ScrollView>
  );
}

var styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { paddingTop: 28, paddingBottom: 32 },
  content: tabContent,
  title: tabTitle,
  topUpPanel: { marginTop: 14 },
  balanceCard: { backgroundColor: COLORS.primary, alignItems: 'center', paddingVertical: 24 },
  balanceLabel: { color: '#D8F0E4', fontSize: 13 },
  balanceValue: { color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 6 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginTop: 20, marginBottom: 10 },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },
  quickChip: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
    marginBottom: 8,
  },
  quickChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
  methodList: { marginBottom: 20 },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  methodRowActive: { borderColor: COLORS.primary, backgroundColor: '#E8F5EE' },
  methodText: { fontSize: 14, color: COLORS.textPrimary, marginLeft: 10 },
  methodTextActive: { color: COLORS.primary, fontWeight: '700' },
  methodCheck: { marginLeft: 'auto' },
  txList: { marginBottom: 20 },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: RADIUS.md,
    marginBottom: 10,
  },
  txIconWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#E8F5EE', alignItems: 'center', justifyContent: 'center' },
  txInfo: { flex: 1, marginLeft: 10 },
  txName: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  txDate: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  txCost: { fontSize: 13, fontWeight: '700', color: COLORS.danger },
});

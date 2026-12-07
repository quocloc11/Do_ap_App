// src/screens/HistoryScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import Card from '../components/Card';
import AppButton from '../components/AppButton';
import { COLORS, RADIUS, SHADOW, tabContent, tabTitle } from '../theme';

const displayEnergy = kwh => kwh > 0 && kwh < 0.001
  ? `${(kwh * 1000000).toLocaleString('vi-VN', { maximumFractionDigits: 6 })} mWh`
  : `${kwh.toLocaleString('vi-VN', { maximumFractionDigits: 6 })} kWh`;

function paymentStatus(tx) {
  if (tx.receivableStatus === 'voided') return 'Đã hủy khoản phải thu';
  if (tx.cost === 0) return 'Không phát sinh phí';
  if (tx.settlementStatus === 'confirmed' && tx.settledVnd >= tx.cost) return 'Đã thanh toán';
  if (tx.settledVnd > 0) return 'Đã thu một phần';
  return 'Chưa xác nhận thu tiền';
}

export default function HistoryScreen({ navigation }) {
  var app = useApp();
  var history = app.history;

  var selectedState = useState(null);
  var selected = selectedState[0];
  var setSelected = selectedState[1];

  function openDetail(tx) {
    return function () {
      if (tx.sessionId) {
        navigation.navigate('SessionMonitor', { sessionId: tx.sessionId });
      } else {
        setSelected(tx);
      }
    };
  }

  function closeDetail() {
    setSelected(null);
  }

  function renderItem(itemInfo) {
    var tx = itemInfo.item;
    var dateObj = new Date(tx.date);
    return (
      <TouchableOpacity style={styles.txRow} onPress={openDetail(tx)}>
        <View style={styles.txIconWrap}>
          <Ionicons name="receipt-outline" size={18} color={COLORS.primary} />
        </View>
        <View style={styles.txInfo}>
          <Text style={styles.txName} numberOfLines={1}>
            {app.stations.find(station => station.id === tx.stationId)?.name || tx.stationName || 'Trạm chưa xác định'}
          </Text>
          <Text style={styles.txDate}>
            {tx.date ? dateObj.toLocaleString('vi-VN') : 'Chưa có thời điểm'}
          </Text>
          <Text style={styles.txMeta}>
            {displayEnergy(tx.energyKwh)} · {tx.durationMin} phút
          </Text>
        </View>
        <View style={styles.txRight}>
          <Text style={styles.txCost}>{tx.cost.toLocaleString('vi-VN')}d</Text>
          <Text style={styles.txMeta}>{paymentStatus(tx)}</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
        </View>
      </TouchableOpacity>
    );
  }

  function keyExtractor(item) {
    return item.id;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Lịch sử sạc</Text>

      <FlatList
        ListHeaderComponent={app.historyError ? <Text accessibilityRole="alert">{app.historyError}</Text> : null}
        data={history}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="document-text-outline" size={40} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>{!app.transactionsLoaded && !app.historyError ? 'Đang tải phiên sạc…'
              : app.historyError ? 'Chưa tải được lịch sử.' : 'Chưa có phiên sạc.'}</Text>
          </View>
        }
      />

      <Modal visible={!!selected} animationType="slide" transparent onRequestClose={closeDetail}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selected ? (
              <View>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Hóa đơn sạc</Text>
                  <TouchableOpacity onPress={closeDetail}>
                    <Ionicons name="close" size={24} color={COLORS.textPrimary} />
                  </TouchableOpacity>
                </View>

                <Card style={styles.invoiceCard}>
                  <InvoiceRow label="Mã giao dịch" value={selected.id} />
                  <InvoiceRow label="Trạm sạc" value={selected.stationName} />
                  <InvoiceRow label="Thời gian" value={new Date(selected.date).toLocaleString('vi-VN')} />
                  <InvoiceRow label="Thẻ RFID" value={selected.cardId} />
                  <View style={styles.divider} />
                  <InvoiceRow label="Điện năng tiêu thụ" value={displayEnergy(selected.energyKwh)} />
                  <InvoiceRow label="Thời gian sạc" value={selected.durationMin + ' phut'} />
                  <View style={styles.divider} />
                  <InvoiceRow label="Tổng tiền" value={selected.cost.toLocaleString('vi-VN') + 'd'} highlight />
                </Card>

                <AppButton title="Đóng" onPress={closeDetail} style={styles.closeBtn} />
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function InvoiceRow(props) {
  var valueStyle = [styles.invoiceValue];
  if (props.highlight) valueStyle.push({ color: COLORS.primary, fontSize: 18 });
  return (
    <View style={styles.invoiceRow}>
      <Text style={styles.invoiceLabel}>{props.label}</Text>
      <Text style={valueStyle}>{props.value}</Text>
    </View>
  );
}

var styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 28 },
  title: { ...tabContent, ...tabTitle },
  listContent: { ...tabContent, paddingBottom: 32 },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: RADIUS.md,
    marginBottom: 10,
    ...SHADOW,
  },
  txIconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E8F5EE', alignItems: 'center', justifyContent: 'center' },
  txInfo: { flex: 1, marginLeft: 12 },
  txName: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  txDate: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  txMeta: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  txRight: { alignItems: 'flex-end' },
  txCost: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 4 },
  emptyWrap: { alignItems: 'center', marginTop: 60 },
  emptyText: { color: COLORS.textSecondary, marginTop: 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  invoiceCard: {},
  invoiceRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  invoiceLabel: { fontSize: 13, color: COLORS.textSecondary },
  invoiceValue: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, maxWidth: '60%', textAlign: 'right' },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 8 },
  closeBtn: { marginTop: 16 },
});

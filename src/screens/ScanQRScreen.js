// src/screens/ScanQRScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Vibration } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import AppButton from '../components/AppButton';
import { COLORS, RADIUS } from '../theme';

export default function ScanQRScreen(props) {
  var navigation = props.navigation;
  var app = useApp();
  var stations = app.stations;
  var startChargingSession = app.startChargingSession;

  var [scanning, setScanning] = useState(false);

  // Giả lập hành động camera quét thành công mã QR dán trên trụ sạc
  function handleBarCodeScanned(scannedData) {
    setScanning(true);
    Vibration.vibrate(100); // Rung nhẹ báo quét thành công

    // Giả sử mã QR chứa chuỗi định danh, ví dụ: "STATION:ST001" hoặc "ESP32_001"
    var targetId = scannedData || 'ST001';
    var station = stations.find(function (s) {
      return s.id === targetId || s.name.indexOf(targetId) !== -1;
    });

    if (!station) {
      station = stations[0]; // Mặc định lấy trạm đầu nếu chuỗi khớp giả lập
    }

    var defaultCard = (app.user && app.user.rfidCards && app.user.rfidCards[0]) ? app.user.rfidCards[0].cardId : 'QR-SESSION-01';

    setTimeout(function () {
      setScanning(false);
      startChargingSession(station, defaultCard);
      navigation.replace('Charging');
    }, 800);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={function () { navigation.goBack(); }}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Quét mã QR Trụ Sạc</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.cameraPreview}>
        <View style={styles.viewfinder}>
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
          <Ionicons name="scan-outline" size={64} color={COLORS.primary} style={styles.scanIconAnim} />
        </View>
        <Text style={styles.instruction}>Đưa camera hướng về mã QR trên trụ sạc để bắt đầu phiên sạc tự động</Text>
      </View>

      <View style={styles.footer}>
        <AppButton
          title={scanning ? "Đang xử lý kết nối..." : "Mô phỏng quét thành công (ST001)"}
          onPress={function () { handleBarCodeScanned('ST001'); }}
          loading={scanning}
          disabled={scanning}
        />
      </View>
    </View>
  );
}

var styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#fff' },
  cameraPreview: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  viewfinder: {
    width: 250,
    height: 250,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanIconAnim: { opacity: 0.8 },
  corner: { position: 'absolute', width: 30, height: 30, borderColor: COLORS.primary, borderWidth: 4 },
  topLeft: { top: 0, left: 0, borderBottomWidth: 0, borderRightWidth: 0 },
  topRight: { top: 0, right: 0, borderBottomWidth: 0, borderLeftWidth: 0 },
  bottomLeft: { bottom: 0, left: 0, borderTopWidth: 0, borderRightWidth: 0 },
  bottomRight: { bottom: 0, right: 0, borderTopWidth: 0, borderLeftWidth: 0 },
  instruction: { color: '#aaa', fontSize: 13, textAlign: 'center', marginTop: 32, paddingHorizontal: 20 },
  footer: { padding: 24, backgroundColor: 'rgba(0,0,0,0.8)' },
});
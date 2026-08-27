// src/screens/RFIDScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import Card from '../components/Card';
import { COLORS } from '../theme';

export default function RFIDScreen(props) {
  var route = props.route;
  var navigation = props.navigation;
  var stationId = route.params.stationId;

  var app = useApp();
  var user = app.user;
  var stations = app.stations;
  var startChargingSession = app.startChargingSession;

  var station = null;
  for (var i = 0; i < stations.length; i++) {
    if (stations[i].id === stationId) {
      station = stations[i];
      break;
    }
  }

  var modeState = useState('scan'); // scan | manual
  var mode = modeState[0];
  var setMode = modeState[1];

  var scanningState = useState(false);
  var scanning = scanningState[0];
  var setScanning = scanningState[1];

  var scanResultState = useState(null); // null | 'success' | 'fail'
  var scanResult = scanResultState[0];
  var setScanResult = scanResultState[1];

  var manualCodeState = useState('');
  var manualCode = manualCodeState[0];
  var setManualCode = manualCodeState[1];

  var errorState = useState('');
  var error = errorState[0];
  var setError = errorState[1];

  // react-native-reanimated 3.16: dung shared value thay cho Animated.Value cua RN core
  var scale = useSharedValue(1);

  useEffect(function () {
    if (scanning) {
      scale.value = withRepeat(
        withSequence(
          withTiming(1.25, { duration: 700, easing: Easing.ease }),
          withTiming(1, { duration: 700, easing: Easing.ease })
        ),
        -1,
        false
      );
    } else {
      cancelAnimation(scale);
      scale.value = withTiming(1, { duration: 200 });
    }
    return function () {
      cancelAnimation(scale);
    };
  }, [scanning]);

  var animatedCircleStyle = useAnimatedStyle(function () {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  var defaultCard = null;
  // Sửa rfidCards thành rfid_cards cho khớp với Firestore
  const userCards = user ? (user.rfid_cards || user.rfidCards || []) : [];

  if (userCards.length > 0) {
    for (var j = 0; j < userCards.length; j++) {
      if (userCards[j].isDefault) {
        defaultCard = userCards[j];
        break;
      }
    }
    if (!defaultCard) defaultCard = userCards[0];
  }
  function handleScan() {
    setScanning(true);
    setScanResult(null);
    setError('');
    // Gia lap thoi gian doc the NFC/RFID (ESP32 + module RC522 doc the thuc ~1-2s)
    setTimeout(function () {
      setScanning(false);
      if (defaultCard) {
        setScanResult('success');
        setTimeout(function () {
          startChargingSession(station, defaultCard.cardId);
          navigation.replace('Charging');
        }, 700);
      } else {
        setScanResult('fail');
        setError('Ban chua lien ket the RFID nao. Vui long vao Ho so de them the.');
      }
    }, 1800);
  }

  function handleManualSubmit() {
    setError('');
    if (!manualCode || manualCode.length < 4) {
      setError('Ma the khong hop le (toi thieu 4 ky tu)');
      return;
    }
    startChargingSession(station, manualCode.toUpperCase());
    navigation.replace('Charging');
  }

  function selectScanMode() {
    setMode('scan');
  }

  function selectManualMode() {
    setMode('manual');
  }

  function goBack() {
    navigation.goBack();
  }

  var scanIconName = scanResult === 'success' ? 'checkmark' : scanResult === 'fail' ? 'close' : 'card-outline';
  var scanHintText = scanning
    ? 'Dang doc the RFID...'
    : scanResult === 'success'
      ? 'Xac thuc thanh cong! Dang mo khoa sac...'
      : scanResult === 'fail'
        ? 'Xac thuc that bai'
        : 'Dua the RFID gan dau doc tai tram sac';

  var outerCircleStyle = [styles.scanCircleOuter, animatedCircleStyle];
  if (scanResult === 'success') outerCircleStyle.push({ borderColor: COLORS.success });
  if (scanResult === 'fail') outerCircleStyle.push({ borderColor: COLORS.danger });

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backBtn} onPress={goBack}>
        <Ionicons name="arrow-back" size={22} color="#fff" />
      </TouchableOpacity>

      <Text style={styles.title}>Xac thuc the RFID</Text>
      <Text style={styles.subtitle}>{station ? station.name : ''}</Text>

      <View style={styles.tabRow}>
        <TouchableOpacity style={[styles.tab, mode === 'scan' && styles.tabActive]} onPress={selectScanMode}>
          <Text style={[styles.tabText, mode === 'scan' && styles.tabTextActive]}>Quet the</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, mode === 'manual' && styles.tabActive]} onPress={selectManualMode}>
          <Text style={[styles.tabText, mode === 'manual' && styles.tabTextActive]}>Nhap ma thu cong</Text>
        </TouchableOpacity>
      </View>

      {mode === 'scan' ? (
        <View style={styles.scanArea}>
          <Animated.View style={outerCircleStyle}>
            <View style={styles.scanCircleInner}>
              <Ionicons name={scanIconName} size={48} color="#fff" />
            </View>
          </Animated.View>

          <Text style={styles.scanHint}>{scanHintText}</Text>

          {defaultCard ? (
            <Card style={styles.cardInfo}>
              <View style={styles.cardInfoRow}>
                <Ionicons name="card" size={20} color={COLORS.primary} />
                <View style={styles.cardInfoText}>
                  <Text style={styles.cardCode}>{defaultCard.cardId}</Text>
                  <Text style={styles.cardVehicle}>{defaultCard.vehicleName}</Text>
                </View>
              </View>
            </Card>
          ) : null}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <AppButton
            title={scanning ? 'Dang quet...' : 'Bat dau quet'}
            onPress={handleScan}
            loading={scanning}
            disabled={scanning}
            style={styles.scanBtn}
          />
        </View>
      ) : (
        <View style={styles.manualArea}>
          <AppInput
            label="Ma the RFID"
            value={manualCode}
            onChangeText={setManualCode}
            placeholder="VD: RFID-7F3A21"
            icon="keypad-outline"
            error={error}
          />
          <AppButton title="Xac nhan" onPress={handleManualSubmit} />
        </View>
      )}
    </View>
  );
}

var styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.dark, padding: 20, paddingTop: 56 },
  backBtn: { width: 40, height: 40, marginBottom: 8 },
  title: { fontSize: 20, fontWeight: '800', color: '#fff' },
  subtitle: { fontSize: 13, color: '#A9C2C0', marginTop: 4, marginBottom: 20 },
  tabRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 12, padding: 4, marginBottom: 24 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { color: '#A9C2C0', fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: '#fff' },
  scanArea: { alignItems: 'center', marginTop: 20 },
  scanCircleOuter: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanCircleInner: {
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanHint: { color: '#fff', fontSize: 14, marginTop: 24, textAlign: 'center', paddingHorizontal: 20 },
  cardInfo: { marginTop: 20, width: '100%' },
  cardInfoRow: { flexDirection: 'row', alignItems: 'center' },
  cardInfoText: { marginLeft: 10 },
  cardCode: { fontWeight: '700', color: COLORS.textPrimary, fontSize: 14 },
  cardVehicle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  scanBtn: { marginTop: 24, width: '100%' },
  error: { color: '#FF8A8A', marginTop: 14, textAlign: 'center' },
  manualArea: { marginTop: 12 },
});

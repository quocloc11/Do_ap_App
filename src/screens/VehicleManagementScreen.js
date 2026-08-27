// src/screens/VehicleManagementScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import Card from '../components/Card';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import { COLORS, RADIUS } from '../theme';

export default function VehicleManagementScreen(props) {
  var navigation = props.navigation;
  var app = useApp();
  var user = app.user;

  // Trạng thái danh sách xe cục bộ mô phỏng
  var [vehicles, setVehicles] = useState([
    { id: 'V1', name: 'VinFast Klara S', type: 'Xe máy điện', connector: 'Type 2', capacity: '3.5 kWh' },
    { id: 'V2', name: 'VinFast VF e34', type: 'Ô tô điện', connector: 'CCS2', capacity: '42 kWh' },
  ]);

  var [showAdd, setShowAdd] = useState(false);
  var [vehicleName, setVehicleName] = useState('');
  var [connectorType, setConnectorType] = useState('Type 2');
  var [batteryCap, setBatteryCap] = useState('');

  function handleAddVehicle() {
    if (!vehicleName) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên phương tiện');
      return;
    }
    var newV = {
      id: 'V' + Date.now(),
      name: vehicleName,
      type: 'Xe điện cá nhân',
      connector: connectorType,
      capacity: batteryCap ? batteryCap + ' kWh' : '7.4 kWh'
    };
    setVehicles(vehicles.concat([newV]));
    setVehicleName('');
    setBatteryCap('');
    setShowAdd(false);
    Alert.alert('Thành công', 'Đã thêm phương tiện mới vào hồ sơ');
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <TouchableOpacity onPress={function () { navigation.goBack(); }}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Quản lý Phương tiện</Text>
        <TouchableOpacity onPress={function () { setShowAdd(!showAdd); }}>
          <Ionicons name={showAdd ? "close-outline" : "add-outline"} size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {vehicles.map(function (v) {
        return (
          <Card key={v.id} style={styles.vehicleCard}>
            <View style={styles.iconWrap}>
              <Ionicons name={v.name.indexOf('VF') !== -1 ? 'car-sport-outline' : 'bicycle-outline'} size={24} color={COLORS.primary} />
            </View>
            <View style={styles.info}>
              <Text style={styles.vName}>{v.name}</Text>
              <Text style={styles.vDetails}>Cổng: {v.connector} | Pin: {v.capacity}</Text>
            </View>
          </Card>
        );
      })}

      {showAdd ? (
        <Card style={styles.formCard}>
          <Text style={styles.formTitle}>Thêm xe điện mới</Text>
          <AppInput label="Tên xe / Biển số" value={vehicleName} onChangeText={setVehicleName} placeholder="VD: VinFast VF8" />
          <AppInput label="Dung lượng pin (kWh)" value={batteryCap} onChangeText={setBatteryCap} placeholder="VD: 82" keyboardNumeric />
          <AppButton title="Lưu phương tiện" onPress={handleAddVehicle} />
        </Card>
      ) : null}
    </ScrollView>
  );
}

var styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 20, paddingTop: 56 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.textPrimary },
  vehicleCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  iconWrap: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#E8F5EE', alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  info: { flex: 1 },
  vName: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  vDetails: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  formCard: { marginTop: 10 },
  formTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 10 },
});
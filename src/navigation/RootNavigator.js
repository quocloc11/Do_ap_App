// src/navigation/RootNavigator.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux'; // 1. Import useSelector từ react-redux

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import MainTabNavigator from './MainTabNavigator';
import ChargerInstallationScreen from '../screens/ChargerInstallationScreen';
import StationDetailScreen from '../screens/StationDetailScreen';
import RFIDScreen from '../screens/RFIDScreen';
import ChargingScreen from '../screens/ChargingScreen';
import SessionMonitorScreen from '../screens/SessionMonitorScreen';

var Stack = createNativeStackNavigator();

export default function RootNavigator() {
  // 2. Lấy trạng thái isLoggedIn từ Redux Store (thay vì dùng useApp)
  var { isLoggedIn } = useSelector((state) => state.auth);

  if (!isLoggedIn) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen navigationKey="signedOut" name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
      </Stack.Navigator>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen navigationKey="signedIn" name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen name="ChargerInstallation" component={ChargerInstallationScreen} />
      <Stack.Screen name="StationDetail" component={StationDetailScreen} />
      <Stack.Screen name="RFID" component={RFIDScreen} />
      <Stack.Screen name="Charging" component={ChargingScreen} />
      <Stack.Screen name="SessionMonitor" component={SessionMonitorScreen} />
    </Stack.Navigator>
  );
}
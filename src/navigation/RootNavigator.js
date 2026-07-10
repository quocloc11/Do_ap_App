// src/navigation/RootNavigator.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import MainTabNavigator from './MainTabNavigator';
import StationDetailScreen from '../screens/StationDetailScreen';
import RFIDScreen from '../screens/RFIDScreen';
import ChargingScreen from '../screens/ChargingScreen';

var Stack = createNativeStackNavigator();

export default function RootNavigator() {
  var app = useApp();
  var isLoggedIn = app.isLoggedIn;

  if (!isLoggedIn) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
      </Stack.Navigator>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen name="StationDetail" component={StationDetailScreen} />
      <Stack.Screen name="RFID" component={RFIDScreen} />
      <Stack.Screen name="Charging" component={ChargingScreen} />
    </Stack.Navigator>
  );
}

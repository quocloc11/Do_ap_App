// App.js
import React, { useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Provider, useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { collection, onSnapshot } from 'firebase/firestore';

import { store } from './src/redux/store';
import { checkAuthStatus } from './src/redux/slices/authSlice';
import { setStations } from './src/redux/slices/stationSlice';
import { db } from './src/firebase';
import { AppProvider } from './src/context/AppContext';
import RootNavigator from './src/navigation/RootNavigator';
import { COLORS } from './src/theme';

function MainApp() {
  const dispatch = useDispatch();
  const { isLoading } = useSelector((state) => state.auth);

  useEffect(() => {
    // Tự động kiểm tra phiên đăng nhập từ AsyncStorage khi khởi động app
    dispatch(checkAuthStatus());
  }, [dispatch]);

  // Lắng nghe real-time danh sách trạm sạc từ Firestore Cloud
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "Stations"), (snapshot) => {
      const list = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          name: data.name,
          address: data.location, // Ánh xạ đúng trường 'location' từ Firestore
          latitude: Number(data.latitude),
          longitude: Number(data.longitude),
          status: data.status ? data.status.toLowerCase() : 'active',
          pricePerKwh: data.price_per_kwh || 3500,
          totalSlots: data.total_slots || 6,
          availableSlots: data.available_slots !== undefined ? data.available_slots : 3,
        };
      });
      console.log("✅ Đã tải thành công danh sách trạm từ Firestore:", list);
      dispatch(setStations(list));
    }, (error) => {
      console.error("❌ Lỗi tải trạm sạc:", error);
    });

    return () => unsubscribe();
  }, [dispatch]);

  if (isLoading) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <RootNavigator />
      <Toast />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <GestureHandlerRootView style={styles.flex1}>
        <SafeAreaProvider>
          <AppProvider>
            <MainApp />
          </AppProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Provider>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  splash: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background
  },
});
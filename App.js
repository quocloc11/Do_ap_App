// App.js
import React, { useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Provider, useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';

import { store } from './src/redux/store';
import { checkAuthStatus, logoutUser } from './src/redux/slices/authSlice';
import { AppProvider } from './src/context/AppContext';
import RootNavigator from './src/navigation/RootNavigator';
import AppButton from './src/components/AppButton';
import { COLORS } from './src/theme';

function MainApp() {
  const dispatch = useDispatch();
  const { isLoading, restoreError, signingOut, logoutError } = useSelector((state) => state.auth);

  useEffect(() => {
    // Tự động kiểm tra phiên đăng nhập từ AsyncStorage khi khởi động app
    dispatch(checkAuthStatus());
  }, [dispatch]);

  if (isLoading) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (restoreError) {
    return (
      <View style={[styles.splash, styles.restore]}>
        <Text accessibilityRole="alert">{restoreError}</Text>
        {logoutError ? <Text accessibilityRole="alert">{logoutError}</Text> : null}
        <AppButton title="Thử lại" disabled={signingOut} onPress={() => dispatch(checkAuthStatus())} />
        <AppButton title="Xóa phiên trên thiết bị" variant="outline" loading={signingOut} onPress={() => dispatch(logoutUser())} />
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
  restore: { padding: 24, gap: 12 },
  splash: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background
  },
});
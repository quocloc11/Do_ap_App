// src/screens/LoginScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { loginUser, clearError } from '../redux/slices/authSlice';
import AppInput from '../components/AppInput';
import AppButton from '../components/AppButton';
import { COLORS } from '../theme';

export default function LoginScreen(props) {
  var navigation = props.navigation;
  var dispatch = useDispatch();

  var { loading, error } = useSelector((state) => state.auth);

  var [email, setEmail] = useState('');
  var [password, setPassword] = useState('');

  function handleLogin() {
    dispatch(clearError());

    // Validate nhanh phía client
    if (!email.trim() || !password) {
      Toast.show({
        type: 'error',
        text1: 'Thiếu thông tin',
        text2: 'Vui lòng nhập đầy đủ email và mật khẩu',
        position: 'top',
      });
      return;
    }

    dispatch(loginUser({ email: email.trim(), password }))
      .unwrap()
      .then(() => {
        Toast.show({
          type: 'success',
          text1: 'Đăng nhập thành công 🎉',
          text2: 'Đang chuyển vào hệ thống...',
          position: 'top',
          visibilityTime: 1500,
        });
        // Không cần navigate thủ công, RootNavigator tự động bắt state isLoggedIn để chuyển trang
      })
      .catch((err) => {
        Toast.show({
          type: 'error',
          text1: 'Đăng nhập thất bại ❌',
          text2: err || 'Sai thông tin tài khoản hoặc mật khẩu',
          position: 'top',
        });
      });
  }

  function goToRegister() {
    navigation.navigate('Register');
  }

  return (
    <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.logoWrap}>
          <View style={styles.logoCircle}>
            <Ionicons name="flash" size={42} color="#fff" />
          </View>
          <Text style={styles.appName}>EV Charge Station</Text>
          <Text style={styles.tagline}>Hệ thống quản lý trạm sạc thông minh - Enterprise Edition</Text>
        </View>

        <View style={styles.form}>
          <AppInput
            label="Email đăng nhập"
            value={email}
            onChangeText={setEmail}
            placeholder="email@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            icon="mail-outline"
          />
          <AppInput
            label="Mật khẩu"
            value={password}
            onChangeText={setPassword}
            placeholder="********"
            secureTextEntry
            icon="lock-closed-outline"
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <AppButton title="Đăng nhập" onPress={handleLogin} loading={loading} style={styles.loginBtn} />

          <TouchableOpacity style={styles.registerLink} onPress={goToRegister}>
            <Text style={styles.registerText}>
              Chưa có tài khoản? <Text style={styles.registerHighlight}>Đăng ký ngay</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

var styles = StyleSheet.create({
  flex1: { flex: 1 },
  container: { flexGrow: 1, backgroundColor: COLORS.background, padding: 24, justifyContent: 'center' },
  logoWrap: { alignItems: 'center', marginBottom: 36 },
  logoCircle: { width: 84, height: 84, borderRadius: 42, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 14, elevation: 4 },
  appName: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary },
  tagline: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6, textAlign: 'center', paddingHorizontal: 20 },
  form: { width: '100%' },
  errorText: { color: COLORS.danger, marginBottom: 12, textAlign: 'center', fontSize: 13, fontWeight: '600' },
  loginBtn: { marginTop: 8 },
  registerLink: { marginTop: 22, alignItems: 'center' },
  registerText: { color: COLORS.textSecondary, fontSize: 14 },
  registerHighlight: { color: COLORS.primary, fontWeight: '700' },
});
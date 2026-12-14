// src/screens/RegisterScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { useDispatch, useSelector } from 'react-redux';
import { registerUser } from '../redux/slices/authSlice';
import AppInput from '../components/AppInput';
import AppButton from '../components/AppButton';
import { COLORS } from '../theme';

export default function RegisterScreen(props) {
  var navigation = props.navigation;
  var dispatch = useDispatch();

  // Lấy trạng thái loading từ Redux Store
  var { loading } = useSelector((state) => state.auth);

  var [fullName, setFullName] = useState('');
  var [email, setEmail] = useState('');
  var [phone, setPhone] = useState('');
  var [password, setPassword] = useState('');
  var [error, setError] = useState('');

  function handleRegister() {
    setError('');

    if (!fullName || !email || !password) {
      setError('Vui lòng điền đầy đủ thông tin bắt buộc!');
      return;
    }

    // Gọi Redux Thunk đăng ký tài khoản qua Backend Node.js
    dispatch(registerUser({ full_name: fullName.trim(), email, phone, password }))
      .unwrap()
      .then(() => {
        Toast.show({
          type: 'success',
          text1: 'Đăng ký thành công! 🎉',
          text2: 'Vui lòng đăng nhập lại bằng tài khoản mới.',
          position: 'top',
          visibilityTime: 2500,
        });

        // Đăng ký xong chờ 1.5 giây rồi điều hướng dứt điểm về trang Login
        setTimeout(() => {
          navigation.navigate('Login');
        }, 1500);
      })
      .catch((err) => {
        setError(err);
        Toast.show({
          type: 'error',
          text1: 'Đăng ký thất bại ❌',
          text2: err || 'Có lỗi xảy ra',
          position: 'top',
        });
      });
  }

  function goBack() {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Login');
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>

        <Text style={styles.title}>Tạo tài khoản mới</Text>
        <Text style={styles.subtitle}>Đăng ký để bắt đầu sử dụng trạm sạc thông minh</Text>

        <View style={styles.form}>
          <AppInput label="Họ và tên" value={fullName} onChangeText={setFullName} placeholder="Nguyen Van A" icon="person-outline" />
          <AppInput label="Email" value={email} onChangeText={setEmail} placeholder="email@example.com" keyboardType="email-address" icon="mail-outline" />
          <AppInput label="Số điện thoại" value={phone} onChangeText={setPhone} placeholder="09xxxxxxxx" keyboardType="phone-pad" icon="call-outline" />
          <AppInput label="Mật khẩu" value={password} onChangeText={setPassword} placeholder="********" secureTextEntry icon="lock-closed-outline" />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <AppButton title="Đăng ký" onPress={handleRegister} loading={loading} style={styles.registerBtn} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

var styles = StyleSheet.create({
  flex1: { flex: 1 },
  container: { flexGrow: 1, backgroundColor: COLORS.background, padding: 24 },
  backBtn: { marginTop: 8, marginBottom: 16, width: 40, height: 40, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6, marginBottom: 24 },
  form: { width: '100%' },
  error: { color: COLORS.danger, marginBottom: 8, textAlign: 'center' },
  registerBtn: { marginTop: 8 },
});
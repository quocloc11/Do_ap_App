// src/screens/LoginScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import AppInput from '../components/AppInput';
import AppButton from '../components/AppButton';
import { COLORS } from '../theme';

export default function LoginScreen(props) {
  var navigation = props.navigation;
  var app = useApp();

  var emailState = useState('');
  var email = emailState[0];
  var setEmail = emailState[1];

  var passwordState = useState('');
  var password = passwordState[0];
  var setPassword = passwordState[1];

  var errorState = useState('');
  var error = errorState[0];
  var setError = errorState[1];

  var loadingState = useState(false);
  var loading = loadingState[0];
  var setLoading = loadingState[1];

  function handleLogin() {
    setError('');
    setLoading(true);
    app
      .login(email, password)
      .catch(function (e) {
        setError(e.message);
      })
      .finally(function () {
        setLoading(false);
      });
  }

  function goToRegister() {
    navigation.navigate('Register');
  }

  return (
    <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.logoWrap}>
          <View style={styles.logoCircle}>
            <Ionicons name="flash" size={42} color="#fff" />
          </View>
          <Text style={styles.appName}>EV Charge Station</Text>
          <Text style={styles.tagline}>Sac xe dien an toan - thanh toan tu dong</Text>
        </View>

        <View style={styles.form}>
          <AppInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="loc842211@gmail.com"
            keyboardType="email-address"
            icon="mail-outline"
          />
          <AppInput
            label="Mat khau"
            value={password}
            onChangeText={setPassword}
            placeholder="********"
            secureTextEntry
            icon="lock-closed-outline"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <AppButton title="Dang nhap" onPress={handleLogin} loading={loading} style={styles.loginBtn} />

          <TouchableOpacity style={styles.registerLink} onPress={goToRegister}>
            <Text style={styles.registerText}>
              Chua co tai khoan? <Text style={styles.registerHighlight}>Dang ky ngay</Text>
            </Text>
          </TouchableOpacity>

          <Text style={styles.demoNote}>* Demo: nhap email va mat khau bat ky de dang nhap</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

var styles = StyleSheet.create({
  flex1: { flex: 1 },
  container: { flexGrow: 1, backgroundColor: COLORS.background, padding: 24, justifyContent: 'center' },
  logoWrap: { alignItems: 'center', marginBottom: 36 },
  logoCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  appName: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  tagline: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, textAlign: 'center' },
  form: { width: '100%' },
  error: { color: COLORS.danger, marginBottom: 8, textAlign: 'center' },
  loginBtn: { marginTop: 8 },
  registerLink: { marginTop: 18, alignItems: 'center' },
  registerText: { color: COLORS.textSecondary, fontSize: 14 },
  registerHighlight: { color: COLORS.primary, fontWeight: '700' },
  demoNote: { textAlign: 'center', color: COLORS.textSecondary, fontSize: 11, marginTop: 24 },
});

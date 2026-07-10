// src/screens/RegisterScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import AppInput from '../components/AppInput';
import AppButton from '../components/AppButton';
import { COLORS } from '../theme';

export default function RegisterScreen(props) {
  var navigation = props.navigation;
  var app = useApp();

  var fullNameState = useState('');
  var fullName = fullNameState[0];
  var setFullName = fullNameState[1];

  var emailState = useState('');
  var email = emailState[0];
  var setEmail = emailState[1];

  var phoneState = useState('');
  var phone = phoneState[0];
  var setPhone = phoneState[1];

  var passwordState = useState('');
  var password = passwordState[0];
  var setPassword = passwordState[1];

  var errorState = useState('');
  var error = errorState[0];
  var setError = errorState[1];

  var loadingState = useState(false);
  var loading = loadingState[0];
  var setLoading = loadingState[1];

  function handleRegister() {
    setError('');
    setLoading(true);
    app
      .register(fullName, email, phone, password)
      .catch(function (e) {
        setError(e.message);
      })
      .finally(function () {
        setLoading(false);
      });
  }

  function goBack() {
    navigation.goBack();
  }

  return (
    <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>

        <Text style={styles.title}>Tao tai khoan moi</Text>
        <Text style={styles.subtitle}>Dang ky de bat dau su dung tram sac thong minh</Text>

        <View style={styles.form}>
          <AppInput label="Ho va ten" value={fullName} onChangeText={setFullName} placeholder="Nguyen Van A" icon="person-outline" />
          <AppInput label="Email" value={email} onChangeText={setEmail} placeholder="email@example.com" keyboardType="email-address" icon="mail-outline" />
          <AppInput label="So dien thoai" value={phone} onChangeText={setPhone} placeholder="09xxxxxxxx" keyboardType="phone-pad" icon="call-outline" />
          <AppInput label="Mat khau" value={password} onChangeText={setPassword} placeholder="********" secureTextEntry icon="lock-closed-outline" />
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <AppButton title="Dang ky" onPress={handleRegister} loading={loading} style={styles.registerBtn} />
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

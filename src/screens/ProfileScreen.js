// src/screens/ProfileScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import Card from '../components/Card';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import { COLORS, RADIUS } from '../theme';

export default function ProfileScreen() {
  var app = useApp();
  var user = app.user;
  var logout = app.logout;
  var linkRfidCard = app.linkRfidCard;

  var showAddFormState = useState(false);
  var showAddForm = showAddFormState[0];
  var setShowAddForm = showAddFormState[1];

  var newCardIdState = useState('');
  var newCardId = newCardIdState[0];
  var setNewCardId = newCardIdState[1];

  var newVehicleNameState = useState('');
  var newVehicleName = newVehicleNameState[0];
  var setNewVehicleName = newVehicleNameState[1];

  var errorState = useState('');
  var error = errorState[0];
  var setError = errorState[1];

  var loadingState = useState(false);
  var loading = loadingState[0];
  var setLoading = loadingState[1];

  function toggleAddForm() {
    setShowAddForm(function (v) {
      return !v;
    });
    setError('');
  }

  function handleAddCard() {
    setError('');
    setLoading(true);
    linkRfidCard(newCardId, newVehicleName)
      .then(function () {
        setNewCardId('');
        setNewVehicleName('');
        setShowAddForm(false);
      })
      .catch(function (e) {
        setError(e.message);
      })
      .finally(function () {
        setLoading(false);
      });
  }

  function handleLogout() {
    Alert.alert('Dang xuat', 'Ban co chac muon dang xuat?', [
      { text: 'Huy', style: 'cancel' },
      { text: 'Dang xuat', style: 'destructive', onPress: logout },
    ]);
  }

  var rfidCards = (user && user.rfidCards) || [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <Text style={styles.title}>Ho so cua toi</Text>

      <Card style={styles.profileCard}>
        <View style={styles.avatarCircle}>
          <Ionicons name="person" size={32} color="#fff" />
        </View>
        <Text style={styles.userName}>{user ? user.fullName : ''}</Text>
        <Text style={styles.userEmail}>{user ? user.email : ''}</Text>
        <Text style={styles.userPhone}>{user ? user.phone : ''}</Text>
      </Card>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>The RFID da lien ket</Text>
        <TouchableOpacity onPress={toggleAddForm}>
          <Ionicons name={showAddForm ? 'close-circle-outline' : 'add-circle-outline'} size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {rfidCards.length === 0 ? (
        <Text style={styles.emptyText}>Ban chua lien ket the RFID nao.</Text>
      ) : (
        rfidCards.map(function (card) {
          return (
            <Card key={card.cardId} style={styles.rfidCard}>
              <View style={styles.rfidIconWrap}>
                <Ionicons name="card" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.rfidInfo}>
                <Text style={styles.rfidCode}>{card.cardId}</Text>
                <Text style={styles.rfidVehicle}>{card.vehicleName}</Text>
              </View>
              {card.isDefault ? (
                <View style={styles.defaultBadge}>
                  <Text style={styles.defaultBadgeText}>Mac dinh</Text>
                </View>
              ) : null}
            </Card>
          );
        })
      )}

      {showAddForm ? (
        <Card style={styles.addForm}>
          <AppInput
            label="Ma the RFID moi"
            value={newCardId}
            onChangeText={setNewCardId}
            placeholder="VD: RFID-A1B2C3"
            icon="card-outline"
          />
          <AppInput
            label="Ten xe (tuy chon)"
            value={newVehicleName}
            onChangeText={setNewVehicleName}
            placeholder="VD: Xe may dien VinFast"
            icon="bicycle-outline"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <AppButton title="Lien ket the" onPress={handleAddCard} loading={loading} />
        </Card>
      ) : null}

      <AppButton title="Dang xuat" variant="outline" onPress={handleLogout} style={styles.logoutBtn} />
    </ScrollView>
  );
}

var styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 20, paddingTop: 56, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 16 },
  profileCard: { alignItems: 'center', paddingVertical: 24 },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  userName: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  userEmail: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  userPhone: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  emptyText: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 10 },
  rfidCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  rfidIconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E8F5EE', alignItems: 'center', justifyContent: 'center' },
  rfidInfo: { flex: 1, marginLeft: 12 },
  rfidCode: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  rfidVehicle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  defaultBadge: { backgroundColor: '#E8F5EE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  defaultBadgeText: { fontSize: 11, color: COLORS.primary, fontWeight: '700' },
  addForm: { marginTop: 4, marginBottom: 16 },
  error: { color: COLORS.danger, marginBottom: 8 },
  logoutBtn: { marginTop: 24 },
});

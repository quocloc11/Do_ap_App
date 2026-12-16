import { profileName } from '../services/profileName';
import api, { apiError } from '../services/api';
// src/screens/ProfileScreen.js (Giao diện đã được làm to rõ, hiện đại)
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useApp } from '../context/AppContext';
import { logoutUser } from '../redux/slices/authSlice';
import Card from '../components/Card';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import { COLORS, RADIUS, tabContent, tabTitle } from '../theme';

export default function ProfileScreen({ navigation }) {
  const dispatch = useDispatch();
  const { signingOut, logoutError } = useSelector(state => state.auth);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const { user, token, refreshAccount } = useApp();
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState('');
  const [profileError, setProfileError] = useState('');
  const [savingName, setSavingName] = useState(false);

  async function saveName() {
    if (!name.trim() || savingName) return;
    setSavingName(true);
    setProfileError('');
    try {
      await api.patch('/me', { full_name: name.trim() }, { headers: { Authorization: `Bearer ${token}` } });
      refreshAccount();
      setEditingName(false);
    } catch (error) {
      setProfileError(apiError(error));
    } finally {
      setSavingName(false);
    }
  }

  var rfidCards = (user && (user.rfid_cards || user.rfidCards)) || [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={tabContent}>
      <Text style={styles.title}>Hồ sơ cá nhân</Text>
      <AppButton title="Đăng ký lắp trụ" variant="outline" onPress={() => navigation.navigate('ChargerInstallation')} />

      {/* Thẻ thông tin User làm to rõ */}
      <Card style={styles.profileCard}>
        <View style={styles.avatarCircle}>
          <Ionicons name="person" size={40} color="#fff" />
        </View>
        <Text style={styles.userName}>{profileName(user) || 'Chưa cập nhật họ và tên'}</Text>
        <Text style={styles.userEmail}>{user ? user.email : 'email@example.com'}</Text>
        <Text style={styles.userPhone}>{user ? user.phone : '09xxxxxxxx'}</Text>
        <AppButton title="Sửa họ và tên" variant="ghost" onPress={() => {
          setName(profileName(user));
          setProfileError('');
          setEditingName(true);
        }} />
        {editingName && <View style={{ width: '100%', gap: 8 }}>
          <AppInput label="Họ và tên" autoCapitalize="words" value={name} onChangeText={setName} maxLength={100} editable={!savingName} />
          {profileError ? <Text accessibilityRole="alert" style={styles.error}>{profileError}</Text> : null}
          <AppButton title="Lưu họ và tên" loading={savingName} disabled={!name.trim()} onPress={saveName} />
          <AppButton title="Hủy" variant="ghost" disabled={savingName} onPress={() => setEditingName(false)} />
        </View>}
      </Card>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Thẻ RFID đã liên kết</Text>
      </View>
      <Text style={styles.emptyText}>Liên hệ quầy dịch vụ để nhận hoặc thay thẻ RFID. Mang thẻ đến quầy nếu bạn đã có thẻ.</Text>

      {rfidCards.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Ionicons name="card-outline" size={36} color={COLORS.textSecondary} style={{ marginBottom: 8 }} />
          <Text style={styles.emptyText}>Bạn chưa liên kết thẻ RFID nào.</Text>
        </Card>
      ) : (
        rfidCards.map(function (card, index) {
          return (
            <Card key={card.card_id || card.cardId || index} style={styles.rfidCard}>
              <View style={styles.rfidIconWrap}>
                <Ionicons name="card" size={24} color={COLORS.primary} />
              </View>
              <View style={styles.rfidInfo}>
                <Text style={styles.rfidCode}>{card.card_id || card.cardId}</Text>
                <Text style={styles.rfidVehicle}>{card.vehicle_name || card.vehicleName}</Text>
              </View>
              {card.locked === true ? (
                <View style={styles.defaultBadge}><Text style={styles.lockedLabel}>Đã khóa</Text></View>
              ) : card.isDefault ? (
                <View style={styles.defaultBadge}>
                  <Text style={styles.defaultBadgeText}>Mặc định</Text>
                </View>
              ) : null}
            </Card>
          );
        })
      )}

      <AppButton title="Đăng xuất tài khoản" variant="outline" onPress={() => setConfirmLogout(true)} style={styles.logoutBtn} />
      <Modal visible={confirmLogout} transparent animationType="fade"
        onRequestClose={() => { if (!signingOut) setConfirmLogout(false); }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={styles.formTitle}>Đăng xuất?</Text>
            <Text style={styles.modalText}>Bạn sẽ cần đăng nhập lại để xem ví và phiên sạc.</Text>
            {logoutError ? <Text accessibilityRole="alert" style={styles.error}>{logoutError}</Text> : null}
            <AppButton title="Đăng xuất" variant="danger" loading={signingOut} onPress={() => dispatch(logoutUser())} />
            <AppButton title="Hủy" variant="ghost" disabled={signingOut} onPress={() => setConfirmLogout(false)} />
          </View>
        </View>
      </Modal>
      </View>
    </ScrollView>
  );
}

var styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { paddingTop: 28, paddingBottom: 32 },
  title: tabTitle,
  lockedLabel: { color: COLORS.danger, fontSize: 12, fontWeight: '600' },
  cardNotice: { color: COLORS.success, marginBottom: 12 },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: 'rgba(15,23,42,0.55)' },
  modalCard: { width: '100%', maxWidth: 400, borderRadius: RADIUS.md, padding: 20, gap: 8, backgroundColor: '#fff' },
  modalText: { marginBottom: 8, color: COLORS.textSecondary },

  // Profile Card
  profileCard: { alignItems: 'center', paddingVertical: 30, borderRadius: 16 },
  avatarCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  userName: { fontSize: 20, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 4 },
  userEmail: { fontSize: 15, color: COLORS.textSecondary, marginBottom: 2, fontWeight: '500' },
  userPhone: { fontSize: 15, color: COLORS.textSecondary, fontWeight: '500' },

  // Section Header
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 28, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
  addIconBtn: { padding: 2 },

  // Empty state card
  emptyCard: { alignItems: 'center', paddingVertical: 24, backgroundColor: '#FAFAFA' },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '500' },

  // RFID Card Item
  rfidCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, paddingVertical: 14 },
  rfidIconWrap: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#E8F5EE', alignItems: 'center', justifyContent: 'center' },
  rfidInfo: { flex: 1, marginLeft: 14 },
  rfidCode: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  rfidVehicle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 3, fontWeight: '500' },
  defaultBadge: { backgroundColor: '#E8F5EE', paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.full },
  defaultBadgeText: { fontSize: 12, color: COLORS.primary, fontWeight: '700' },

  // Add Form
  addForm: { marginTop: 8, marginBottom: 16, padding: 18 },
  formTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 12 },
  error: { color: COLORS.danger, marginBottom: 12, fontSize: 13, textAlign: 'center', fontWeight: '600' },

  // Logout Button
  logoutBtn: { marginTop: 32, borderColor: COLORS.danger },
});
// src/screens/HomeScreen.js (Smart Color Marker & Modern Map UI)
import React, { useState, useMemo } from 'react';
import { Platform, View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { profileName } from '../services/profileName';
import StationMap from '../components/StationMap';
import { distanceKm, formatKm, hasCoordinates, useStationNavigation } from '../services/stationNavigation';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApiData } from '../services/useApiData';
import { COLORS, RADIUS, SHADOW, tabContent } from '../theme';

var STATUS_CONFIG = {
  active: { text: 'Hoạt động', color: COLORS.success, bg: '#E8F5EE' },
  maintenance: { text: 'Bảo trì', color: COLORS.warning, bg: '#FFF8E1' },
  offline: { text: 'Ngoại tuyến', color: COLORS.danger, bg: '#FFEBEE' },
};

export default function HomeScreen(props) {
  var navigation = props.navigation;

  const { user, stations, stationsError, token, onUnauthorized } = useApp();
  const focused = useIsFocused();
  const { top } = useSafeAreaInsets();
  const { data: sessions } = useApiData(focused && token ? '/me/sessions' : null, token, 0, onUnauthorized);
  const currentSession = sessions?.find(item => ['active', 'charging'].includes(item.status))
    || sessions?.find(item => item.amountDue > 0);
  const directions = useStationNavigation(token);
  const { position } = directions;
  const [selectedId, setSelectedId] = useState(null);

  var [search, setSearch] = useState('');
  var [viewMode, setViewMode] = useState('map');

  var filteredStations = useMemo(
    function () {
      if (!search.trim()) return stations;
      var q = search.trim().toLowerCase();
      return stations.filter(function (s) {
        return (
          (s.name && s.name.toLowerCase().indexOf(q) !== -1) ||
          (s.address && s.address.toLowerCase().indexOf(q) !== -1)
        );
      });
    },
    [search, stations]
  );

  const mappedStations = filteredStations.filter(hasCoordinates);
  const ranked = position ? mappedStations.map(station => ({ station, km: distanceKm(position, station) }))
    .sort((a, b) => a.km - b.km) : [];
  const nearest = ranked.find(item => item.station.status === 'active') ?? ranked[0];
  const selected = mappedStations.find(station => station.id === selectedId) ?? nearest?.station;
  const { data: selectedChargers } = useApiData(focused && selected
    ? '/chargers?stationId=' + encodeURIComponent(selected.id) : null);
  const readyChargers = selectedChargers?.filter(charger =>
    charger.status === 'available' && !charger.offline && !charger.monitoringOnly);
  const route = directions.routeStationId === selected?.id ? directions.route : null;
  const distance = selected && position ? distanceKm(position, selected) : null;
  const listStations = position
    ? [...ranked.map(item => ({ ...item.station, distance: item.km })), ...filteredStations.filter(station => !hasCoordinates(station))]
    : filteredStations;

  function selectStation(id) {
    setSelectedId(id);
    directions.clearRoute();
  }

  function toggleViewMode() {
    setViewMode(function (m) {
      return m === 'map' ? 'list' : 'map';
    });
  }

  function goToWallet() {
    navigation.navigate('WalletTab');
  }

  function goToStation(stationId) {
    navigation.navigate('StationDetail', { stationId: stationId });
  }

  function renderListItem(itemInfo) {
    return <StationListItem station={itemInfo.item} onPress={goToStation} />;
  }

  const name = profileName(user);
  const userName = name || user?.email || 'Thành viên';
  var walletBalance = user ? (user.wallet_balance || user.walletBalance || 0) : 0;

  const sessionBanner = currentSession ? (
    <TouchableOpacity accessibilityRole="button" style={Platform.OS === 'web' ? styles.sessionBanner : [styles.sessionBanner, styles.nativeSessionBanner]}
        onPress={() => navigation.navigate('SessionMonitor', { sessionId: currentSession.id })}>
        <Text>{currentSession.amountDue > 0 ? 'Có khoản từ phiên cũ · Xem chi tiết'
          : 'Đang có phiên sạc · Xem số đo'}</Text>
      </TouchableOpacity>
  ) : null;

  return (
    <View style={[styles.container, Platform.OS !== 'web' && { paddingTop: top }]}>
      {/* Header Dashboard Cao Cấp */}
      {stationsError ? <Text accessibilityRole="alert">{stationsError}</Text> : null}
      {Platform.OS === 'web' && sessionBanner}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <Text style={styles.greeting}>Xin chào, 👋</Text>
          <Text style={styles.userName} numberOfLines={1}>{userName}</Text>
          {user && !name ? <TouchableOpacity accessibilityRole="button" onPress={() => navigation.navigate('ProfileTab')}>
            <Text>Cập nhật họ và tên</Text>
          </TouchableOpacity> : null}
        </View>
        <TouchableOpacity style={styles.walletPill} onPress={goToWallet} activeOpacity={0.8}>
          <View style={styles.walletIconWrap}>
            <Ionicons name="wallet" size={15} color={COLORS.primary} />
          </View>
          <Text style={styles.walletText}>{walletBalance.toLocaleString('vi-VN')}đ</Text>
        </TouchableOpacity>
      </View>

      {Platform.OS !== 'web' && sessionBanner}

      {/* Thanh tìm kiếm & Nút chuyển đổi View Mode */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm trạm sạc, địa điểm..."
            placeholderTextColor={COLORS.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>
        <TouchableOpacity style={styles.toggleBtn} accessibilityRole="button"
          accessibilityLabel={viewMode === 'map' ? 'Xem danh sách trạm' : 'Xem bản đồ trạm'}
          onPress={toggleViewMode} activeOpacity={0.8}>
          <Ionicons name={viewMode === 'map' ? 'list' : 'map-outline'} size={21} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {viewMode === 'map' ? (
        <View style={styles.mapFrame}>
          <View style={styles.mapCaption}>
            <Text style={{ flex: 1, color: COLORS.textSecondary }}>{mappedStations.length} trạm có vị trí</Text>
            <TouchableOpacity accessibilityRole="button" disabled={directions.locating} onPress={directions.locate} style={styles.mapAction}>
              <Ionicons name="locate-outline" size={16} color={COLORS.primary} />
              <Text style={styles.mapActionText}>{directions.locating ? 'Đang định vị…' : 'Vị trí của tôi'}</Text>
            </TouchableOpacity>
          </View>
          {directions.locationError ? <Text accessibilityRole="alert" style={styles.mapHint}>{directions.locationError}</Text> : null}
          <StationMap stations={mappedStations} position={position} selectedId={selected?.id}
            route={route?.coordinates} onStationPress={selectStation} />
          {selected && <View style={styles.routePanel}>
            <Text style={styles.stationAddress}>{nearest?.station.id === selected.id
              ? (selected.status === 'active' ? 'Trạm hoạt động gần nhất · đường chim bay' : 'Gần nhất theo đường chim bay') : 'Trạm đang chọn'}</Text>
            <Text style={styles.mapStationName}>{selected.name || selected.id}</Text>
            {readyChargers && <Text>{readyChargers.length
              ? `${readyChargers.length} trụ sẵn sàng · ${readyChargers[0].code || readyChargers[0].id}`
              : 'Chưa có trụ báo sẵn sàng'}</Text>}
            {route ? <Text>{formatKm(route.distanceM / 1000)} đường lái xe · khoảng {Math.max(1, Math.round(route.durationSec / 60))} phút</Text>
              : distance != null ? <Text>{formatKm(distance)} đường chim bay</Text> : null}
            {directions.routeStationId === selected.id && directions.routeError
              ? <Text accessibilityRole="alert">{directions.routeError}</Text> : null}
            <View style={styles.mapActions}>
              {position && <TouchableOpacity accessibilityRole="button" style={styles.mapAction}
                disabled={directions.routing} onPress={() => directions.showRoute(selected)}>
                <Text style={styles.mapActionText}>{directions.routing ? 'Đang tìm đường…' : 'Xem đường lái xe'}</Text>
              </TouchableOpacity>}
              <TouchableOpacity accessibilityRole="button" style={styles.mapAction} onPress={() => goToStation(selected.id)}>
                <Text style={styles.mapActionText}>Chi tiết trạm</Text>
              </TouchableOpacity>
            </View>
          </View>}
        </View>
      ) : (
        <FlatList
          data={listStations}
          keyExtractor={function (item) {
            return item.id;
          }}
          contentContainerStyle={styles.listContent}
          renderItem={renderListItem}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={48} color={COLORS.textSecondary} />
              <Text style={styles.emptyText}>Không tìm thấy trạm sạc phù hợp</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

function StationListItem(props) {
  var station = props.station;
  var onPress = props.onPress;
  var statusInfo = STATUS_CONFIG[station.status] || { text: 'Chưa xác định', color: COLORS.textSecondary, bg: COLORS.background };

  function handlePress() {
    onPress(station.id);
  }

  return (
    <TouchableOpacity style={styles.stationCard} onPress={handlePress} activeOpacity={0.9}>
      <View style={styles.stationIconWrap}>
        <Ionicons name="flash" size={24} color={COLORS.primary} />
      </View>
      <View style={styles.stationInfo}>
        <Text style={styles.stationName} numberOfLines={1}>{station.name}</Text>
        <Text style={styles.stationAddress} numberOfLines={1}>{station.address}{station.distance != null ? ` · ${formatKm(station.distance)}` : ''}</Text>

        <View style={styles.stationMetaRow}>
          <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
            <View style={[styles.statusDot, { backgroundColor: statusInfo.color }]} />
            <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.text}</Text>
          </View>
          <Text style={styles.slotsText}>
            {'Xem trụ sạc'}
          </Text>
        </View>
      </View>
      <View style={styles.chevronWrap}>
        <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
      </View>
    </TouchableOpacity>
  );
}

var styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  sessionBanner: { padding: 12, backgroundColor: '#e0f0ff' },
  nativeSessionBanner: { marginHorizontal: 16, marginVertical: 8, minHeight: 44, justifyContent: 'center', borderRadius: 12 },

  mapFrame: { flex: 1, minHeight: 340, margin: 12, marginTop: 0, borderRadius: 18, overflow: 'hidden', backgroundColor: COLORS.surface },
  mapHint: { paddingHorizontal: 12, paddingBottom: 8, color: COLORS.textSecondary },
  routePanel: { padding: 12, gap: 4, backgroundColor: COLORS.surface },
  mapStationName: { fontSize: 16, fontWeight: '700', color: COLORS.primaryDark },
  mapActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  mapAction: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 7,
    backgroundColor: '#e8f5ee', borderRadius: 8 },
  mapActionText: { color: COLORS.primaryDark, fontWeight: '600' },
  mapCaption: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8 },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  userInfo: { flex: 1, marginRight: 12 },
  greeting: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
  userName: { fontSize: 19, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 },

  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5EE',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  walletIconWrap: { marginRight: 5 },
  walletText: { color: COLORS.primary, fontWeight: '800', fontSize: 13 },

  // Search & Toggle Row
  searchRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F6F8',
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    height: 46,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary, marginLeft: 8, fontWeight: '500' },

  toggleBtn: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.md,
    backgroundColor: '#F5F6F8',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },

  // Station List Item Card
  listContent: { ...tabContent, paddingBottom: 32 },
  stationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 14,
    ...SHADOW,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  stationIconWrap: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    backgroundColor: '#E8F5EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  stationInfo: { flex: 1 },
  stationName: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  stationAddress: { fontSize: 13, color: COLORS.textSecondary, marginTop: 3, fontWeight: '500' },

  stationMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    marginRight: 10,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  statusText: { fontSize: 11, fontWeight: '700' },
  slotsText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '700' },

  chevronWrap: { paddingLeft: 8 },

  // Empty State
  emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 60 },
  emptyText: { fontSize: 15, color: COLORS.textSecondary, marginTop: 12, fontWeight: '600' },
});
// src/screens/HomeScreen.js (Smart Color Marker & Modern Map UI)
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Platform } from 'react-native';
import MapView, { Marker, Callout } from '../components/StationMap';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useIsFocused } from '@react-navigation/native';
import { useApiData } from '../services/useApiData';
import { COLORS, RADIUS, SHADOW } from '../theme';

var STATUS_CONFIG = {
  active: { text: 'Hoạt động', color: COLORS.success, bg: '#E8F5EE' },
  maintenance: { text: 'Bảo trì', color: COLORS.warning, bg: '#FFF8E1' },
  offline: { text: 'Ngoại tuyến', color: COLORS.danger, bg: '#FFEBEE' },
};

// 🌟 Cấu hình màu sắc Marker thông minh theo trạng thái trạm & số cổng trống
function getMarkerStyling(station) {
  var isOfflineOrMaint = station.status !== 'active';
  if (station.deviceProtocol === 'v2' && !isOfflineOrMaint) {
    return { badgeColor: COLORS.primary, iconName: 'flash', label: 'Xem trụ' };
  }
  var available = station.availableSlots || 0;
  var total = station.totalSlots || 0;

  if (isOfflineOrMaint) {
    // Bảo trì hoặc ngoại tuyến -> Màu Đỏ/Xám cảnh báo
    return {
      badgeColor: COLORS.danger,
      iconName: 'warning-outline',
      label: 'Bảo trì',
    };
  } else if (available === 0) {
    // Hoạt động nhưng hết chỗ -> Màu Vàng/Cam
    return {
      badgeColor: COLORS.warning,
      iconName: 'time-outline',
      label: 'Hết chỗ',
    };
  } else {
    // Hoạt động tốt & còn chỗ -> Màu Xanh chủ đạo
    return {
      badgeColor: COLORS.primary,
      iconName: 'flash',
      label: `${available}/${total}`,
    };
  }
}

export default function HomeScreen(props) {
  var navigation = props.navigation;

  const { user, stations, stationsError, token, onUnauthorized } = useApp();
  const focused = useIsFocused();
  const { data: sessions } = useApiData(focused && token ? '/me/sessions' : null, token, 0, onUnauthorized);
  const currentSession = sessions?.find(item => ['active', 'charging'].includes(item.status))
    || sessions?.find(item => item.amountDue > 0)
    || sessions?.filter(item => item.receipt?.endedAt)
      .sort((a, b) => b.receipt.endedAt.localeCompare(a.receipt.endedAt))[0];

  const watchedSession = useRef(null);
  useEffect(() => {
    if (!focused || !sessions || !token) return;
    const previous = watchedSession.current?.token === token ? watchedSession.current.id : null;
    const active = sessions.find(item => ['active', 'charging'].includes(item.status));
    const ended = sessions.find(item => item.id === previous &&
      !['active', 'charging'].includes(item.status) && item.receipt);
    watchedSession.current = { token, id: active?.id };
    if (ended) navigation.navigate('SessionMonitor', { sessionId: ended.id });
  }, [focused, sessions, token, navigation]);

  var [search, setSearch] = useState('');
  var [viewMode, setViewMode] = useState(Platform.OS === 'web' ? 'list' : 'map');

  var filteredStations = useMemo(
    function () {
      if (!search.trim()) return stations;
      var q = search.toLowerCase();
      return stations.filter(function (s) {
        return (
          (s.name && s.name.toLowerCase().indexOf(q) !== -1) ||
          (s.address && s.address.toLowerCase().indexOf(q) !== -1)
        );
      });
    },
    [search, stations]
  );

  var initialRegion = {
    latitude: 10.8231,
    longitude: 106.6297,
    latitudeDelta: 0.08,
    longitudeDelta: 0.08,
  };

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

  var userName = user ? (user.full_name || user.fullName) : 'Thành viên';
  var walletBalance = user ? (user.wallet_balance || user.walletBalance || 0) : 0;

  return (
    <View style={styles.container}>
      {/* Header Dashboard Cao Cấp */}
      {stationsError ? <Text accessibilityRole="alert">{stationsError}</Text> : null}
      {currentSession && <TouchableOpacity accessibilityRole="button" style={{ padding: 12, backgroundColor: '#e0f0ff' }}
        onPress={() => navigation.navigate('SessionMonitor', { sessionId: currentSession.id })}>
        <Text>{currentSession.amountDue > 0 ? 'Có phiên cần thanh toán · Xem hóa đơn'
          : currentSession.receipt ? 'Xem hóa đơn phiên gần nhất' : 'Đang có phiên sạc · Xem số đo'}</Text>
      </TouchableOpacity>}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <Text style={styles.greeting}>Xin chào, 👋</Text>
          <Text style={styles.userName} numberOfLines={1}>{userName}</Text>
        </View>
        <TouchableOpacity style={styles.walletPill} onPress={goToWallet} activeOpacity={0.8}>
          <View style={styles.walletIconWrap}>
            <Ionicons name="wallet" size={15} color={COLORS.primary} />
          </View>
          <Text style={styles.walletText}>{walletBalance.toLocaleString('vi-VN')}đ</Text>
        </TouchableOpacity>
      </View>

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
        {Platform.OS !== 'web' && <TouchableOpacity style={styles.toggleBtn} onPress={toggleViewMode} activeOpacity={0.8}>
          <Ionicons name={viewMode === 'map' ? 'list' : 'map-outline'} size={21} color={COLORS.primary} />
        </TouchableOpacity>}
      </View>

      {/* Chú thích màu sắc bản đồ (Legend) hỗ trợ người dùng tối đa */}
      {viewMode === 'map' ? (
        <View style={styles.mapLegendBar}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.success }]} />
            <Text style={styles.legendText}>Trống chỗ</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.warning }]} />
            <Text style={styles.legendText}>Hết slot</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.danger }]} />
            <Text style={styles.legendText}>Bảo trì</Text>
          </View>
        </View>
      ) : null}

      {/* Nội dung chính: Bản đồ Smart Marker hoặc Danh sách */}
      {viewMode === 'map' ? (
        <MapView
          style={styles.map}
          initialRegion={initialRegion}
          showsUserLocation={true}
          showsMyLocationButton={true}
        >
          {filteredStations.filter(station => Number.isFinite(station.latitude) && Number.isFinite(station.longitude)).map(function (station) {
            var markerInfo = getMarkerStyling(station);

            function handleMarkerPress() {
              goToStation(station.id);
            }

            return (
              <Marker
                key={station.id}
                coordinate={{ latitude: station.latitude, longitude: station.longitude }}
                onPress={handleMarkerPress}
              >
                {/* 🌟 SMART MARKER ĐA MÀU SẮC TRỰC QUAN */}
                <View style={[styles.customMarkerContainer, { borderColor: markerInfo.badgeColor }]}>
                  <View style={[styles.markerIconBg, { backgroundColor: markerInfo.badgeColor }]}>
                    <Ionicons name={markerInfo.iconName} size={13} color="#fff" />
                  </View>
                  <Text style={styles.markerText}>
                    {station.deviceProtocol !== 'v2' && station.availableSlots !== undefined ? `${station.availableSlots}/${station.totalSlots}` : markerInfo.label}
                  </Text>
                </View>

                <Callout onPress={handleMarkerPress} tooltip>
                  <View style={styles.calloutBox}>
                    <Text style={styles.calloutTitle}>{station.name}</Text>
                    <Text style={styles.calloutSub} numberOfLines={1}>{station.address}</Text>
                    <View style={[styles.calloutFooter, { backgroundColor: station.status === 'active' ? '#E8F5EE' : '#FFEBEE' }]}>
                      <Text style={[styles.calloutBadgeText, { color: markerInfo.badgeColor }]}>
                        {station.status === 'active' ? (station.deviceProtocol === 'v2' ? 'Xem trạng thái từng trụ' : `⚡ Còn ${station.availableSlots} cổng trống`) : '🛠️ Đang bảo trì / Tạm ngưng'}
                      </Text>
                    </View>
                  </View>
                </Callout>
              </Marker>
            );
          })}
        </MapView>
      ) : (
        <FlatList
          data={filteredStations}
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
  var statusInfo = STATUS_CONFIG[station.status] || STATUS_CONFIG.active;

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
        <Text style={styles.stationAddress} numberOfLines={1}>{station.address}</Text>

        <View style={styles.stationMetaRow}>
          <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
            <View style={[styles.statusDot, { backgroundColor: statusInfo.color }]} />
            <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.text}</Text>
          </View>
          <Text style={styles.slotsText}>
            {station.deviceProtocol === 'v2' ? 'Xem trụ sạc' : `⚡ ${station.availableSlots}/${station.totalSlots} trống`}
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

  // Map Legend (Chú thích trực quan ngay trên bản đồ)
  mapLegendBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    elevation: 2,
    zIndex: 5,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 10,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 5,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },

  // Map & Custom Marker Style
  map: { flex: 1 },

  customMarkerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.full,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderWidth: 2,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  markerIconBg: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 5,
  },
  markerText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },

  // Callout Popup Style
  calloutBox: {
    width: 220,
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.md,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    marginBottom: 6,
  },
  calloutTitle: { fontWeight: '800', fontSize: 14, color: COLORS.textPrimary, marginBottom: 2 },
  calloutSub: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 8, fontWeight: '500' },
  calloutFooter: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: RADIUS.sm,
    alignSelf: 'flex-start',
  },
  calloutBadgeText: { fontSize: 11, fontWeight: '700' },

  // Station List Item Card
  listContent: { padding: 20, paddingBottom: 40 },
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
// src/screens/HomeScreen.js
import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { COLORS, RADIUS, SHADOW } from '../theme';

var STATUS_LABEL = {
  active: { text: 'Hoat dong', color: COLORS.success },
  maintenance: { text: 'Bao tri', color: COLORS.warning },
  offline: { text: 'Ngoai tuyen', color: COLORS.danger },
};

export default function HomeScreen(props) {
  var navigation = props.navigation;
  var app = useApp();
  var stations = app.stations;
  var user = app.user;

  var searchState = useState('');
  var search = searchState[0];
  var setSearch = searchState[1];

  var viewModeState = useState('map'); // map | list
  var viewMode = viewModeState[0];
  var setViewMode = viewModeState[1];

  var filteredStations = useMemo(
    function () {
      if (!search.trim()) return stations;
      var q = search.toLowerCase();
      return stations.filter(function (s) {
        return s.name.toLowerCase().indexOf(q) !== -1 || s.address.toLowerCase().indexOf(q) !== -1;
      });
    },
    [search, stations]
  );

  var initialRegion = {
    latitude: 10.8231,
    longitude: 106.6297,
    latitudeDelta: 0.15,
    longitudeDelta: 0.15,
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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Xin chao,</Text>
          <Text style={styles.userName}>{(user && user.fullName) || 'Ban'}</Text>
        </View>
        <TouchableOpacity style={styles.walletPill} onPress={goToWallet}>
          <Ionicons name="wallet-outline" size={16} color={COLORS.primary} />
          <Text style={styles.walletText}>{((user && user.walletBalance) || 0).toLocaleString('vi-VN')}d</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tim tram sac theo ten, dia chi..."
            placeholderTextColor={COLORS.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <TouchableOpacity style={styles.toggleBtn} onPress={toggleViewMode}>
          <Ionicons name={viewMode === 'map' ? 'list-outline' : 'map-outline'} size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {viewMode === 'map' ? (
        <MapView style={styles.map} initialRegion={initialRegion}>
          {filteredStations.map(function (station) {
            var pinColor =
              station.status !== 'active'
                ? COLORS.warning
                : station.availableSlots > 0
                ? COLORS.primary
                : COLORS.danger;

            function handleMarkerPress() {
              goToStation(station.id);
            }

            return (
              <Marker
                key={station.id}
                coordinate={{ latitude: station.latitude, longitude: station.longitude }}
                pinColor={pinColor}
                onPress={handleMarkerPress}
              >
                <Callout onPress={handleMarkerPress}>
                  <View style={styles.calloutBox}>
                    <Text style={styles.calloutTitle}>{station.name}</Text>
                    <Text style={styles.calloutSub}>
                      {station.availableSlots}/{station.totalSlots} cho trong
                    </Text>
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
        />
      )}
    </View>
  );
}

function StationListItem(props) {
  var station = props.station;
  var onPress = props.onPress;
  var status = STATUS_LABEL[station.status];

  function handlePress() {
    onPress(station.id);
  }

  return (
    <TouchableOpacity style={styles.stationCard} onPress={handlePress}>
      <View style={styles.stationIconWrap}>
        <Ionicons name="flash" size={22} color={COLORS.primary} />
      </View>
      <View style={styles.stationInfo}>
        <Text style={styles.stationName}>{station.name}</Text>
        <Text style={styles.stationAddress}>{station.address}</Text>
        <View style={styles.stationMetaRow}>
          <View style={[styles.statusDot, { backgroundColor: status.color }]} />
          <Text style={[styles.statusText, { color: status.color }]}>{status.text}</Text>
          <Text style={styles.slotsText}>
            {' '}
            * {station.availableSlots}/{station.totalSlots} cho
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
    </TouchableOpacity>
  );
}

var styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 12,
  },
  greeting: { fontSize: 13, color: COLORS.textSecondary },
  userName: { fontSize: 19, fontWeight: '800', color: COLORS.textPrimary },
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5EE',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  walletText: { color: COLORS.primary, fontWeight: '700', fontSize: 13, marginLeft: 6 },
  searchRow: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 10 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 44,
    marginRight: 10,
    ...SHADOW,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary, marginLeft: 8 },
  toggleBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW,
  },
  map: { flex: 1 },
  listContent: { padding: 16 },
  calloutBox: { width: 180 },
  calloutTitle: { fontWeight: '700' },
  calloutSub: { fontSize: 12, color: '#666' },
  stationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    marginBottom: 12,
    ...SHADOW,
  },
  stationIconWrap: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: '#E8F5EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stationInfo: { flex: 1 },
  stationName: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  stationAddress: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  stationMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  statusDot: { width: 7, height: 7, borderRadius: 4, marginRight: 4 },
  statusText: { fontSize: 12, fontWeight: '600' },
  slotsText: { fontSize: 12, color: COLORS.textSecondary },
});

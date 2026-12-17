import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import Card from '../components/Card';
import { useApp } from '../context/AppContext';
import api, { apiError } from '../services/api';
import { useApiData } from '../services/useApiData';
import { COLORS } from '../theme';

const statusLabels = {
  pending: 'Chờ Admin duyệt', approved: 'Đã duyệt · Chờ kích hoạt',
  rejected: 'Đã từ chối', activated: 'Đã kích hoạt ESP32', paired: 'ESP32 đã nhận cấu hình',
};

export default function ChargerInstallationScreen({ navigation }) {
  const { token, stations, onUnauthorized } = useApp();
  const focused = useIsFocused();
  const [stationId, selectStation] = useState('');
  const [code, setCode] = useState('');
  const [deviceCode, setDeviceCode] = useState('');
  const [search, setSearch] = useState('');
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [setup, setSetup] = useState(null);
  const { data, error: listError } = useApiData(focused && token ? '/me/charger-requests' : null, token, revision, onUnauthorized, 12000);
  const station = stations.find(item => item.id === stationId);
  const matching = stations.filter(item =>
    `${item.name || ''} ${item.address || ''}`.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 8);

  async function act(id, body) {
    if (busy) return;
    setBusy(id || 'submit');
    setError('');
    try {
      if (id) {
        const response = await api.post('/me/charger-requests/' + encodeURIComponent(id) + '/claim');
        setSetup({ ...response.data.data, id });
      } else {
        await api.post('/me/charger-requests', body);
        setCode('');
        setDeviceCode('');
        setRevision(value => value + 1);
      }
    } catch (failure) {
      if (failure.response?.status === 401) onUnauthorized();
      else setError(apiError(failure));
    } finally {
      setBusy(null);
    }
  }

  const encodedPairing = setup?.setupUrl?.split('#pair=')[1];
  const pairing = encodedPairing ? decodeURIComponent(encodedPairing) : '';

  async function openSetup() {
    if (Date.parse(setup.expiresAt) <= Date.now()) {
      setSetup(null);
      setError('Mã đã hết hạn. Bấm Kích hoạt ESP32 để lấy mã mới.');
      return;
    }
    try {
      await Linking.openURL(setup.setupUrl);
    } catch {
      setError('Chưa mở được trang ESP32. Kiểm tra điện thoại đã vào Wi-Fi EV-Setup của trụ.');
    }
  }

  return <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 48, gap: 14, width: '100%', maxWidth: 620, alignSelf: 'center' }}>
    <AppButton title="Quay lại" variant="outline" onPress={() => navigation.goBack()} />
    <Text style={{ fontSize: 25, fontWeight: '700', color: COLORS.primaryDark }}>Đăng ký lắp trụ</Text>
    <Card style={{ gap: 10 }}>
      {station ? <>
        <Text style={{ fontWeight: '700' }}>{station.name}</Text><Text>{station.address}</Text>
        <AppButton title="Chọn trạm khác" variant="ghost" onPress={() => selectStation('')} />
      </> : <>
        <AppInput label="Tìm trạm theo tên hoặc địa chỉ" value={search} onChangeText={setSearch} />
        {matching.map(item => <Pressable key={item.id} accessibilityRole="button" onPress={() => selectStation(item.id)}
          style={{ padding: 9, borderBottomWidth: 1, borderColor: '#dbe5df' }}>
          <Text style={{ fontWeight: '600' }}>{item.name}</Text><Text>{item.address}</Text>
        </Pressable>)}
        {!matching.length && <Text>Chưa tìm thấy trạm. Hãy kiểm tra tên hoặc địa chỉ với đơn vị vận hành.</Text>}
      </>}
      <AppInput label="Mã in trên tem trụ" value={code} onChangeText={text => setCode(text.slice(0, 40))} placeholder="Ví dụ TRU-02" />
      <AppInput label="Mã liên kết trên màn hình ESP32" value={deviceCode}
        onChangeText={text => setDeviceCode(text.toUpperCase().slice(0, 14))} placeholder="Ví dụ A1B2-C3D4-E5F6" />
      <Text>Lưu Wi-Fi trên trụ trước để màn hình hiện mã liên kết.</Text>
      <AppButton title="Gửi yêu cầu" disabled={!stationId || !code.trim() || !/^[A-F0-9]{12}$/.test(deviceCode.trim().replace(/-/g, '')) || Boolean(busy)}
        loading={busy === 'submit'} onPress={() => act(null, { stationId, code: code.trim(), deviceCode: deviceCode.trim() })} />
    </Card>
    {error || listError ? <Text accessibilityRole="alert" style={{ color: COLORS.danger }}>{error || listError}</Text> : null}
    <Text style={{ fontSize: 18, fontWeight: '700' }}>Yêu cầu của tôi</Text>
    {data?.length === 0 && <Text>Chưa có yêu cầu.</Text>}
    {data?.map(item => <Card key={item.id} style={{ gap: 8 }}>
      <Text style={{ fontWeight: '700' }}>{item.code} · {stations.find(entry => entry.id === item.stationId)?.name || 'Trạm đã chọn'}</Text>
      <Text>{item.remoteActivation && item.status === 'approved' ? 'Đã duyệt · Đang chờ trụ nhận cấu hình' : statusLabels[item.status]}</Text>
      {item.status === 'approved' && !item.remoteActivation && (setup?.id === item.id ? <View style={{ gap: 8 }}>
        <Text>Vào cài đặt Wi-Fi của điện thoại và chọn mạng EV‑Setup ghi trên màn hình trụ. Quay lại đây, mở trang ESP32 và chọn Wi‑Fi tại nơi lắp.</Text>
        <AppButton title="Mở trang ESP32" onPress={openSetup} />
        {pairing ? <>
          <Text>Nếu trang ESP32 chưa nhận mã, sao chép mã kích hoạt bên dưới rồi dán vào mục Nhập mã kích hoạt trên trụ.</Text>
          <Text selectable accessibilityLabel="Mã kích hoạt trụ">{pairing}</Text>
        </> : null}
      </View> : <AppButton title="Kích hoạt ESP32" disabled={Boolean(busy)} loading={busy === item.id} onPress={() => act(item.id)} />)}
    </Card>)}
  </ScrollView>;
}

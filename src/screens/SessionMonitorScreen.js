import React from 'react';
import { ScrollView, Text } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import AppButton from '../components/AppButton';
import Card from '../components/Card';
import { useApp } from '../context/AppContext';
import { describeUpdate, useApiData } from '../services/useApiData';

export default function SessionMonitorScreen({ route, navigation }) {
  const { sessionId } = route.params;
  const { token, onUnauthorized } = useApp();
  const focused = useIsFocused();
  const { data, error } = useApiData(
    focused && token ? `/me/sessions/${encodeURIComponent(sessionId)}` : null, token, 0, onUnauthorized
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, gap: 16 }}>
      <AppButton title="Quay lại" variant="outline" onPress={() => navigation.goBack()} />
      <Card>
        <Text style={{ fontSize: 18, fontWeight: 'bold' }}>Phiên sạc {sessionId}</Text>
        {error ? <Text accessibilityRole="alert">{error}</Text> : null}
        {!data && !error ? <Text>Đang tải phiên sạc…</Text> : null}
        {data ? (
          <>
            <Text>Trụ {data.chargerId} · {data.status}</Text>
            <Text>{data.source === 'device' ? 'Dữ liệu thiết bị' : 'Nguồn phiên chưa xác định'}</Text>
            {data.reason ? <Text>Lý do dừng {data.reason}</Text> : null}
            {data.startedAt ? <Text>Bắt đầu {new Date(data.startedAt).toLocaleString('vi-VN')}</Text> : null}
            {data.endedAt ? <Text>Kết thúc {new Date(data.endedAt).toLocaleString('vi-VN')}</Text> : null}
            <Text>{describeUpdate(data.updatedAt)}</Text>
          </>
        ) : null}
      </Card>
    </ScrollView>
  );
}

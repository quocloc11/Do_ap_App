import React from 'react';
import { ScrollView, Text, Image } from 'react-native';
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

  const number = value => typeof value === 'number' ? value.toLocaleString('vi-VN', { maximumFractionDigits: 6 }) : '—';
  const receipt = data?.receipt;
  const elapsed = receipt?.elapsedSec ?? data?.elapsedSec;
  const duration = elapsed == null ? '—' : (Math.floor(elapsed / 60) + ' phút ' + elapsed % 60 + ' giây');

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, gap: 16 }}>
      <AppButton title="Quay lại" variant="outline" onPress={() => navigation.goBack()} />
      <Card>
        <Text style={{ fontSize: 18, fontWeight: 'bold' }}>{receipt ? 'Hóa đơn phiên sạc' : 'Phiên sạc'} {sessionId}</Text>
        {error ? <Text accessibilityRole="alert">{error}</Text> : null}
        {!data && !error ? <Text>Đang tải phiên sạc…</Text> : null}
        {data ? (
          <>
            <Text>Trụ {data.chargerId} · {data.status}</Text>
            <Text>{data.source === 'device' ? 'Dữ liệu thiết bị' : 'Nguồn phiên chưa xác định'}</Text>
            <Text>Thời gian sạc {duration}</Text>
            <Text>Điện năng {number(receipt?.energyKwh ?? data.energyKwh)} kWh</Text>
            {receipt ? <>
              <Text>Đơn giá {number(receipt.pricePerKwh)} đ/kWh</Text>
              <Text style={{ fontSize: 18, fontWeight: 'bold' }}>Tổng phí {number(receipt.totalVnd)} đ</Text>
              <Text>Đã thu {number(receipt.collectedVnd)} đ</Text>
              <Text>Còn phải trả {number(receipt.dueVnd)} đ</Text>
              {receipt.totalVnd === 0 ? <Text>Không phát sinh phí</Text>
                : receipt.paymentStatus === 'paid' ? <Text>Đã thanh toán</Text> : <Text>Chờ thanh toán</Text>}
              {receipt.totalVnd > 0 && receipt.paidAt ? <Text>Xác nhận lúc {new Date(receipt.paidAt).toLocaleString('vi-VN')}</Text> : null}
            </> : <Text>Công suất {number(data.powerW)} W</Text>}
            {data.payment ? <>
              <Text style={{ fontWeight: 'bold', marginTop: 10 }}>Quét QR thanh toán phiên sạc</Text>
              <Image source={{ uri: data.payment.qrUrl }} accessibilityLabel="Mã QR thanh toán phiên sạc"
                style={{ width: 220, height: 220, alignSelf: 'center' }} />
              <Text selectable>Nội dung chuyển khoản {data.payment.code}</Text>
              <Text>Đang chờ xác nhận giao dịch.</Text>
            </> : data.amountDue > 0 ? <Text>Chưa có QR cho phiên này.</Text> : null}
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

// src/utils/NotificationService.js
import { Alert } from 'react-native';

export function sendLocalNotification(title, body) {
  // Trong thực tế doanh nghiệp, đây là nơi tích hợp @react-native-firebase/messaging
  // hoặc expo-notifications để hiện thông báo đẩy ngoài màn hình khóa (Push Notification).

  Alert.alert(
    '🔔 THÔNG BÁO HỆ THỐNG SẠC: ' + title,
    body,
    [{ text: 'Đã hiểu', style: 'default' }],
    { cancelable: true }
  );
}
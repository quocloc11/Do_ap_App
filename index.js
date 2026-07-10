// index.js
// Điều hướng truyền thống bằng registerRootComponent - KHÔNG dùng Expo Router.
// react-native-gesture-handler PHẢI được import đầu tiên, trước mọi import khác,
// để tránh lỗi native module chưa kịp khởi tạo trên Android.
import 'react-native-gesture-handler';

import { registerRootComponent } from 'expo';
import App from './App';

// registerRootComponent gọi AppRegistry.registerComponent('main', () => App)
// và xử lý đúng việc load app dù chạy bằng Expo Go hay native build.
registerRootComponent(App);

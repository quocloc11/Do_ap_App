// src/services/api.js
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_URL } from './apiConfig';

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor: Tự động gắn Token vào Header trước khi gửi request đi
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('user_token');
      if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Lỗi đọc token từ bộ nhớ:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export function apiError(error) {
  const message = error.response?.data?.message;
  if (message) return message;
  if (['ECONNABORTED', 'ETIMEDOUT'].includes(error.code)) return 'Máy chủ phản hồi quá chậm. Vui lòng thử lại.';
  if (!error.response) return 'Không kết nối được máy chủ. Hãy kiểm tra Wi-Fi và địa chỉ EXPO_PUBLIC_API_URL.';
  return `Yêu cầu thất bại (${error.response.status}).`;
}

export default api;
// src/services/api.js
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_URL, isWeb } from './apiConfig';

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

api.interceptors.response.use(response => {
  if (response.headers['content-type']?.includes('text/html')) {
    const error = new Error('Máy chủ trả về trang web. Kiểm tra cấu hình chuyển tiếp API.');
    error.code = 'API_RETURNED_HTML';
    throw error;
  }
  return response;
});

export function apiError(error) {
  if (error.code === 'API_RETURNED_HTML') return error.message;
  const message = error.response?.data?.message;
  if (message) return message;
  if (['ECONNABORTED', 'ETIMEDOUT'].includes(error.code)) return 'Máy chủ phản hồi quá chậm. Vui lòng thử lại.';
  if (!error.response || [502, 503, 504].includes(error.response.status)) {
    return isWeb && API_URL === '/api'
      ? 'Không kết nối được API. Hãy kiểm tra backend và mở app qua địa chỉ /app/ của web.'
      : `Không kết nối được máy chủ tại ${API_URL}. Hãy kiểm tra Wi-Fi và địa chỉ API.`;
  }
  return `Yêu cầu thất bại (${error.response.status}).`;
}

export default api;
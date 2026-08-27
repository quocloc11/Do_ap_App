// src/services/chargingService.js
import axios from 'axios';

// Đổi localhost thành IP Wi-Fi của máy tính
const API_BASE_URL = 'http://192.168.1.8:5000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const chargingService = {
  // Lấy danh sách trạm sạc từ Server
  getStations: async () => {
    try {
      const response = await apiClient.get('/stations');
      return response.data.data;
    } catch (error) {
      console.error('Lỗi lấy danh sách trạm:', error);
      throw error;
    }
  },

  // Gửi lệnh dừng sạc & thanh toán lên Server
  stopAndPaySession: async (sessionData) => {
    try {
      const response = await apiClient.post('/charging/stop', sessionData);
      return response.data;
    } catch (error) {
      console.error('Lỗi thanh toán:', error);
      throw error;
    }
  }
};
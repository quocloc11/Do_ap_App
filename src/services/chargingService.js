// src/services/chargingService.js
import apiClient from './api';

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
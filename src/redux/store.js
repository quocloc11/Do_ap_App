// src/redux/store.js
import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import stationReducer from './slices/stationSlice'; // Đảm bảo đã import
import chargingReducer from './slices/chargingSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    station: stationReducer,
    charging: chargingReducer,
  },
});
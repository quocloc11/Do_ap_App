// src/redux/slices/chargingSlice.js
import { createSlice } from '@reduxjs/toolkit'; // Đã sửa lại đúng thư viện

const chargingSlice = createSlice({
  name: 'charging',
  initialState: {
    chargingSession: null,
    history: [],
  },
  reducers: {
    setChargingSession: (state, action) => {
      state.chargingSession = action.payload;
    },
    clearChargingSession: (state) => {
      state.chargingSession = null;
    },
    setHistory: (state, action) => {
      state.history = action.payload;
    }
  }
});

export const { setChargingSession, clearChargingSession, setHistory } = chargingSlice.actions;
export default chargingSlice.reducer;
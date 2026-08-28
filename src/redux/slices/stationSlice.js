// src/redux/slices/stationSlice.js
import { createSlice } from '@reduxjs/toolkit';

const stationSlice = createSlice({
  name: 'station',
  initialState: {
    stations: [],
    loading: false,
  },
  reducers: {
    setStations: (state, action) => {
      state.stations = action.payload;
    },
    setLoadingStations: (state, action) => {
      state.loading = action.payload;
    }
  }
});

export const { setStations, setLoadingStations } = stationSlice.actions;
export default stationSlice.reducer;
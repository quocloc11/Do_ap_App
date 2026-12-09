// src/redux/slices/authSlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { apiError } from '../../services/api';

// 1. Kiểm tra trạng thái đăng nhập khi khởi động App (Persistent Login)
export const checkAuthStatus = createAsyncThunk(
  'auth/checkAuthStatus',
  async (_, thunkAPI) => {
    try {
      const token = await AsyncStorage.getItem('user_token');
      if (token) {
        const { data: { data: user } } = await api.get('/me', { headers: { Authorization: `Bearer ${token}` } });
        return { token, user };
      }
      return null;
    } catch (error) {
      if (error.response?.status === 401) {
        await AsyncStorage.removeItem('user_token');
        return null;
      }
      return thunkAPI.rejectWithValue(apiError(error));
    }
  }
);

// 2. Thunk Đăng nhập chuẩn doanh nghiệp
export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async ({ email, password }, thunkAPI) => {
    try {
      // Validate dữ liệu phía Client trước khi gọi API
      if (!email || !password) {
        return thunkAPI.rejectWithValue('Vui lòng nhập đầy đủ email và mật khẩu');
      }

      const response = await api.post('/auth/login', { email, password });
      const { token, user } = response.data;

      // Lưu trữ an toàn xuống bộ nhớ thiết bị
      await AsyncStorage.setItem('user_token', token);
      await AsyncStorage.removeItem('user_data');

      return { token, user };
    } catch (error) {
      const message = apiError(error);
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// 3. Thunk Đăng xuất (Clean storage)
export const logoutUser = createAsyncThunk(
  'auth/logoutUser',
  async (_, thunkAPI) => {
    try {
      await AsyncStorage.multiRemove(['user_token', 'user_data']);
      return true;
    } catch (error) {
      return thunkAPI.rejectWithValue('Không thể xóa phiên trên thiết bị. Vui lòng thử lại.');
    }
  },
  { condition: (_, { getState }) => !getState().auth.signingOut }
);
export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async ({ email, password, full_name, phone }, thunkAPI) => {
    try {
      const response = await api.post('/auth/register', { email, password, full_name, phone });
      return response.data.user;
    } catch (error) {
      const message = apiError(error);
      return thunkAPI.rejectWithValue(message);
    }
  }
);
const initialState = {
  isLoggedIn: false,
  user: null,
  token: null,
  signingOut: false,
  logoutError: null,
  restoreError: null,
  isLoading: true, // Trạng thái đang kiểm tra token lúc mở app
  loading: false,  // Trạng thái khi bấm nút login
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    deductWalletLocal: (state, action) => {
      if (state.user) {
        const currentBal = state.user.wallet_balance || 0;
        state.user.wallet_balance = Math.max(0, currentBal - action.payload);
      }
    }
  },
  extraReducers: (builder) => {
    builder
      // Check Auth Status (Khi mở app)
      .addCase(checkAuthStatus.pending, (state) => {
        state.isLoading = true;
        state.restoreError = null;
      })
      .addCase(checkAuthStatus.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isLoggedIn = Boolean(action.payload);
        state.token = action.payload?.token ?? null;
        state.user = action.payload?.user ?? null;
      })
      .addCase(checkAuthStatus.rejected, (state, action) => {
        state.isLoading = false;
        state.restoreError = action.payload || 'Không thể kiểm tra phiên đăng nhập.';
        state.isLoggedIn = false;
        state.user = null;
        state.token = null;
      })

      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isLoggedIn = true;
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Logout
      .addCase(logoutUser.pending, (state) => {
        state.signingOut = true;
        state.logoutError = null;
      })
      .addCase(logoutUser.fulfilled, () => ({ ...initialState, isLoading: false }))
      .addCase(logoutUser.rejected, (state, action) => {
        state.signingOut = false;
        state.logoutError = action.payload;
      })

      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
  },
});

export const { clearError, deductWalletLocal } = authSlice.actions;
export default authSlice.reducer;
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AuthState {
  userId: string | null;
  username: string | null;
  token: string | null;
  isAuthenticated: boolean;
  userIconUrl: string | null;
}

const initialState: AuthState = {
  userId: null,
  username: null,
  token: null,
  isAuthenticated: false,
  userIconUrl: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(
      state,
      action: PayloadAction<{
        userId: string;
        username: string;
        token: string;
        userIconUrl?: string | null;
      }>,
    ) {
      state.userId = action.payload.userId;
      state.username = action.payload.username;
      state.token = action.payload.token;
      state.isAuthenticated = true;
      state.userIconUrl = action.payload.userIconUrl ?? null;
    },
    setUserIconUrl(state, action: PayloadAction<string | null>) {
      state.userIconUrl = action.payload;
    },
    logout(state) {
      state.userId = null;
      state.username = null;
      state.token = null;
      state.isAuthenticated = false;
      state.userIconUrl = null;
    },
  },
});

export const { setCredentials, setUserIconUrl, logout } = authSlice.actions;
export default authSlice.reducer;

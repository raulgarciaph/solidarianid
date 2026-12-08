import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';

const AUTH_KEY = 'solidarian_auth';

function loadAuthState() {
  if (typeof window === 'undefined') return undefined;
  try {
    const serialized = localStorage.getItem(AUTH_KEY);
    return serialized ? { auth: JSON.parse(serialized) } : undefined;
  } catch {
    return undefined;
  }
}

export const store = configureStore({
  reducer: {
    auth: authReducer,
  },
  preloadedState: loadAuthState(),
});

store.subscribe(() => {
  if (typeof window === 'undefined') return;
  try {
    const { auth } = store.getState();
    if (auth.isAuthenticated) {
      localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
    } else {
      localStorage.removeItem(AUTH_KEY);
    }
  } catch {
    // ignore write errors
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

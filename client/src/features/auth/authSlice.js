import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as authService from '../../services/authService';
import { getToken, setToken } from '../../services/api';

// Ibtisaam: who is logged in. The JWT is kept in localStorage so a page refresh keeps you signed in.
export const loginUser = createAsyncThunk('auth/login', async ({ email, password }, { rejectWithValue }) => {
  try {
    const data = await authService.login(email, password);
    setToken(data.token);
    return data.user;
  } catch (error) {
    return rejectWithValue(error.message);
  }
});

export const registerUser = createAsyncThunk('auth/register', async (details, { rejectWithValue }) => {
  try {
    const data = await authService.register(details);
    setToken(data.token);
    return data.user;
  } catch (error) {
    return rejectWithValue(error.message);
  }
});

// On page load: if we have a token, ask the server who it belongs to
export const restoreSession = createAsyncThunk('auth/restore', async () => {
  if (!getToken()) return null;
  try {
    return (await authService.fetchMe()).user;
  } catch {
    setToken(null);
    return null;
  }
});

const initialState = {
  user: null,
  role: null,
  isAuthenticated: false,
  ready: false, // true once we know whether someone is logged in
  status: 'idle',
  error: null,
};

const signedIn = (state, user) => {
  state.user = user;
  state.role = user?.role ?? null;
  state.isAuthenticated = Boolean(user);
  state.ready = true;
  state.status = 'idle';
  state.error = null;
};

const authSlice = createSlice({
  name: 'auth',
  initialState,

  reducers: {
    logout: (state) => {
      setToken(null);
      signedIn(state, null);
    },
    clearAuthError: (state) => {
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, action) => signedIn(state, action.payload))
      .addCase(restoreSession.rejected, (state) => signedIn(state, null));

    for (const thunk of [loginUser, registerUser]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.status = 'loading';
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => signedIn(state, action.payload))
        .addCase(thunk.rejected, (state, action) => {
          state.status = 'idle';
          state.error = action.payload || 'Something went wrong. Please try again.';
        });
    }
  },
});

export const { logout, clearAuthError } = authSlice.actions;

export const selectUser = (state) => state.auth.user;
export const selectIsOwner = (state) => state.auth.role === 'storeOwner';

export default authSlice.reducer;

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Async thunks
export const initializeUser = createAsyncThunk(
  'user/initialize',
  async () => {
    try {
      const savedUser = await AsyncStorage.getItem('offlinenet_user');
      if (savedUser) {
        return JSON.parse(savedUser);
      }
      
      // Generate new user
      const newUser = {
        id: require('uuid').v4(),
        username: `User_${Math.random().toString(36).substr(2, 6)}`,
        publicKey: null,
        privateKey: null,
        isAnonymous: false,
        emergencyContacts: [],
        settings: {
          notifications: true,
          locationSharing: true,
          batteryOptimization: true,
        },
        createdAt: Date.now(),
        lastSeen: Date.now(),
      };
      
      await AsyncStorage.setItem('offlinenet_user', JSON.stringify(newUser));
      return newUser;
    } catch (error) {
      throw new Error('Failed to initialize user');
    }
  }
);

export const updateUserProfile = createAsyncThunk(
  'user/updateProfile',
  async ({ username, emergencyContacts }, { getState }) => {
    const currentUser = getState().user.currentUser;
    const updatedUser = {
      ...currentUser,
      username: username || currentUser.username,
      emergencyContacts: emergencyContacts || currentUser.emergencyContacts,
      lastSeen: Date.now(),
    };
    
    await AsyncStorage.setItem('offlinenet_user', JSON.stringify(updatedUser));
    return updatedUser;
  }
);

export const enableAnonymousMode = createAsyncThunk(
  'user/enableAnonymous',
  async () => {
    const tempId = require('uuid').v4();
    const tempKeys = await generateEphemeralKeys();
    
    return {
      tempId,
      tempKeys,
      isAnonymous: true,
    };
  }
);

const userSlice = createSlice({
  name: 'user',
  initialState: {
    currentUser: null,
    isInitialized: false,
    isLoading: false,
    error: null,
    anonymousContext: null,
  },
  reducers: {
    updateLastSeen: (state) => {
      if (state.currentUser) {
        state.currentUser.lastSeen = Date.now();
      }
    },
    clearAnonymousMode: (state) => {
      state.anonymousContext = null;
      if (state.currentUser) {
        state.currentUser.isAnonymous = false;
      }
    },
    updateUserSettings: (state, action) => {
      if (state.currentUser) {
        state.currentUser.settings = {
          ...state.currentUser.settings,
          ...action.payload,
        };
      }
    },
    logout: (state) => {
      state.currentUser = null;
      state.anonymousContext = null;
      state.isInitialized = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initializeUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(initializeUser.fulfilled, (state, action) => {
        state.currentUser = action.payload;
        state.isInitialized = true;
        state.isLoading = false;
      })
      .addCase(initializeUser.rejected, (state, action) => {
        state.error = action.error.message;
        state.isLoading = false;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.currentUser = action.payload;
      })
      .addCase(enableAnonymousMode.fulfilled, (state, action) => {
        state.anonymousContext = {
          tempId: action.payload.tempId,
          tempKeys: action.payload.tempKeys,
        };
        if (state.currentUser) {
          state.currentUser.isAnonymous = true;
        }
      });
  },
});

export const {
  updateLastSeen,
  clearAnonymousMode,
  updateUserSettings,
  logout,
} = userSlice.actions;

export default userSlice.reducer;

// Helper functions
async function generateEphemeralKeys() {
  // Generate ephemeral keys for anonymous mode
  // This would typically use a cryptographic library
  return {
    publicKey: `temp_${Math.random().toString(36).substr(2, 32)}`,
    privateKey: `temp_${Math.random().toString(36).substr(2, 32)}`,
    createdAt: Date.now(),
  };
}
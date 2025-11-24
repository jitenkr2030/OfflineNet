import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Async thunks
export const loadSettings = createAsyncThunk(
  'settings/load',
  async () => {
    try {
      const savedSettings = await AsyncStorage.getItem('offlinenet_settings');
      if (savedSettings) {
        return JSON.parse(savedSettings);
      }
      
      // Return default settings
      return getDefaultSettings();
    } catch (error) {
      console.error('Failed to load settings:', error);
      return getDefaultSettings();
    }
  }
);

export const saveSettings = createAsyncThunk(
  'settings/save',
  async (newSettings, { getState }) => {
    try {
      const currentSettings = getState().settings;
      const updatedSettings = { ...currentSettings, ...newSettings };
      
      await AsyncStorage.setItem('offlinenet_settings', JSON.stringify(updatedSettings));
      return updatedSettings;
    } catch (error) {
      console.error('Failed to save settings:', error);
      throw error;
    }
  }
);

export const resetSettings = createAsyncThunk(
  'settings/reset',
  async () => {
    const defaultSettings = getDefaultSettings();
    await AsyncStorage.setItem('offlinenet_settings', JSON.stringify(defaultSettings));
    return defaultSettings;
  }
);

const getDefaultSettings = () => ({
  // Privacy & Security
  privacy: {
    anonymousMode: false,
    showOnlineStatus: true,
    showReadReceipts: true,
    encryptLocalData: true,
    biometricAuth: false,
    lockApp: false,
  },
  
  // Notifications
  notifications: {
    enabled: true,
    sound: true,
    vibration: true,
    emergencyAlerts: true,
    messageNotifications: true,
    groupNotifications: true,
    soundType: 'default',
  },
  
  // Network & Mesh
  network: {
    autoDiscovery: true,
    discoveryInterval: 5000,
    maxConnections: 10,
    preferWiFiDirect: true,
    enableBluetoothMesh: true,
    batteryOptimization: true,
    backgroundSync: true,
  },
  
  // Location
  location: {
    enabled: false,
    shareWithContacts: false,
    shareWithEmergency: true,
    updateInterval: 10000,
    highAccuracy: false,
    backgroundUpdates: false,
  },
  
  // Emergency Features
  emergency: {
    autoSOS: false,
    emergencyContacts: [],
    sosMessage: 'EMERGENCY - Help needed!',
    locationAccuracy: 50, // meters
    broadcastRange: 1000, // meters
    autoRelay: true,
    emergencyContactsNotified: false,
  },
  
  // UI & Theme
  ui: {
    theme: 'light', // 'light', 'dark', 'auto'
    primaryColor: '#2563eb',
    language: 'en',
    fontSize: 'medium', // 'small', 'medium', 'large'
    chatLayout: 'bubble', // 'bubble', 'compact'
    showTimestamp: true,
    showNetworkStatus: true,
  },
  
  // Performance & Storage
  performance: {
    cacheMessages: true,
    maxCachedMessages: 1000,
    autoCleanupOldMessages: true,
    maxFileSize: 10 * 1024 * 1024, // 10MB
    compressImages: true,
    maxImageQuality: 80,
    backgroundTasks: true,
  },
  
  // Backup & Sync
  backup: {
    autoBackup: true,
    backupInterval: 24 * 60 * 60 * 1000, // 24 hours
    maxBackups: 10,
    encryptBackups: true,
    includeMedia: false,
  },
  
  // Debug & Development
  debug: {
    enabled: false,
    logLevel: 'warn', // 'debug', 'info', 'warn', 'error'
    showNetworkInfo: false,
    testMode: false,
  },
});

const settingsSlice = createSlice({
  name: 'settings',
  initialState: {
    settings: getDefaultSettings(),
    isLoading: false,
    error: null,
    lastSaved: null,
  },
  reducers: {
    updateSetting: (state, action) => {
      const { category, key, value } = action.payload;
      
      if (state.settings[category]) {
        state.settings[category][key] = value;
      }
    },
    updateMultipleSettings: (state, action) => {
      const { category, updates } = action.payload;
      
      if (state.settings[category]) {
        state.settings[category] = {
          ...state.settings[category],
          ...updates,
        };
      }
    },
    resetCategory: (state, action) => {
      const category = action.payload;
      const defaultSettings = getDefaultSettings();
      
      if (defaultSettings[category]) {
        state.settings[category] = defaultSettings[category];
      }
    },
    setTheme: (state, action) => {
      state.settings.ui.theme = action.payload;
    },
    toggleAnonymousMode: (state) => {
      state.settings.privacy.anonymousMode = !state.settings.privacy.anonymousMode;
    },
    addEmergencyContact: (state, action) => {
      const contact = action.payload;
      if (!state.settings.emergency.emergencyContacts.find(c => c.id === contact.id)) {
        state.settings.emergency.emergencyContacts.push(contact);
      }
    },
    removeEmergencyContact: (state, action) => {
      const contactId = action.payload;
      state.settings.emergency.emergencyContacts = 
        state.settings.emergency.emergencyContacts.filter(c => c.id !== contactId);
    },
    updateNetworkConfig: (state, action) => {
      state.settings.network = {
        ...state.settings.network,
        ...action.payload,
      };
    },
    enableBatteryOptimization: (state) => {
      state.settings.network.batteryOptimization = true;
      state.settings.location.backgroundUpdates = false;
      state.settings.performance.backgroundTasks = false;
    },
    disableBatteryOptimization: (state) => {
      state.settings.network.batteryOptimization = false;
      state.settings.location.backgroundUpdates = true;
      state.settings.performance.backgroundTasks = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadSettings.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loadSettings.fulfilled, (state, action) => {
        state.settings = action.payload;
        state.isLoading = false;
        state.lastSaved = Date.now();
      })
      .addCase(loadSettings.rejected, (state, action) => {
        state.error = action.error.message;
        state.isLoading = false;
      })
      .addCase(saveSettings.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(saveSettings.fulfilled, (state, action) => {
        state.settings = action.payload;
        state.isLoading = false;
        state.lastSaved = Date.now();
      })
      .addCase(saveSettings.rejected, (state, action) => {
        state.error = action.error.message;
        state.isLoading = false;
      })
      .addCase(resetSettings.fulfilled, (state, action) => {
        state.settings = action.payload;
        state.lastSaved = Date.now();
      });
  },
});

export const {
  updateSetting,
  updateMultipleSettings,
  resetCategory,
  setTheme,
  toggleAnonymousMode,
  addEmergencyContact,
  removeEmergencyContact,
  updateNetworkConfig,
  enableBatteryOptimization,
  disableBatteryOptimization,
} = settingsSlice.actions;

export default settingsSlice.reducer;
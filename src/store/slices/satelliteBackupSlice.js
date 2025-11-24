/**
 * Satellite Backup Redux Slice - Phase 4
 * State management for satellite backup communication services
 */

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// Async thunks for satellite backup operations
export const initializeSatelliteBackup = createAsyncThunk(
  'satelliteBackup/initialize',
  async (initialData) => {
    // Simulate async initialization
    await new Promise(resolve => setTimeout(resolve, 800));
    return initialData;
  }
);

export const activateSatelliteMode = createAsyncThunk(
  'satelliteBackup/activateMode',
  async (activationData) => {
    // Simulate satellite mode activation
    await new Promise(resolve => setTimeout(resolve, 1000));
    return activationData;
  }
);

export const sendSatelliteEmergency = createAsyncThunk(
  'satelliteBackup/sendEmergency',
  async (emergencyData) => {
    // Simulate satellite emergency transmission
    await new Promise(resolve => setTimeout(resolve, 1500));
    return emergencyData;
  }
);

export const receiveSatelliteMessage = createAsyncThunk(
  'satelliteBackup/receiveMessage',
  async (messageData) => {
    // Simulate satellite message reception
    await new Promise(resolve => setTimeout(resolve, 500));
    return messageData;
  }
);

export const updateSatelliteStatus = createAsyncThunk(
  'satelliteBackup/updateStatus',
  async (statusData) => {
    // Simulate status update
    await new Promise(resolve => setTimeout(resolve, 300));
    return statusData;
  }
);

export const satelliteCommunicationLog = createAsyncThunk(
  'satelliteBackup/logCommunication',
  async (logData) => {
    // Simulate communication logging
    await new Promise(resolve => setTimeout(resolve, 200));
    return logData;
  }
);

export const connectSatelliteProvider = createAsyncThunk(
  'satelliteBackup/connectProvider',
  async (providerData) => {
    // Simulate satellite provider connection
    await new Promise(resolve => setTimeout(resolve, 3000));
    return providerData;
  }
);

export const activateEmergencyBeacon = createAsyncThunk(
  'satelliteBackup/activateBeacon',
  async (beaconData) => {
    // Simulate emergency beacon activation
    await new Promise(resolve => setTimeout(resolve, 800));
    return beaconData;
  }
);

const initialState = {
  // Service status
  serviceInitialized: false,
  serviceVersion: null,
  availableProviders: [],

  // Satellite connection
  satelliteMode: {
    active: false,
    reason: null,
    activatedAt: null,
    connectionAttempts: 0
  },

  // Satellite providers
  satelliteProviders: {},
  currentProvider: null,
  providerStatus: {},

  // GPS and location
  gpsTracker: {
    enabled: false,
    status: 'DISABLED',
    accuracy: 0,
    lastFix: null,
    location: null,
    locationHistory: []
  },

  // Emergency beacon
  emergencyBeacon: {
    active: false,
    beaconId: null,
    transmissionInterval: 300,
    lastTransmission: null,
    frequency: 406.025,
    batteryLevel: 100
  },

  // Communication
  communicationLog: [],
  pendingMessages: {},
  activeTransmissions: {},

  // Emergency messages
  emergencyMessages: {
    sent: {},
    received: {},
    failed: {}
  },

  // Battery and power management
  powerManagement: {
    optimizationEnabled: true,
    lowPowerMode: false,
    satelliteTransmitPower: 'MEDIUM',
    estimatedBatteryLife: 72
  },

  // Signal and connectivity
  signalMetrics: {
    signalStrength: 0,
    connectionQuality: 'UNKNOWN',
    dataUsage: 0,
    transmissionCount: 0
  },

  // Emergency contacts
  emergencyContacts: {},

  // System health
  systemHealth: {
    satelliteModem: 'UNKNOWN',
    gpsModule: 'UNKNOWN',
    emergencyBeacon: 'UNKNOWN',
    lastHealthCheck: null
  },

  // Statistics
  statistics: {
    totalMessagesSent: 0,
    totalMessagesReceived: 0,
    successfulTransmissions: 0,
    failedTransmissions: 0,
    beaconActivations: 0,
    totalConnectionTime: 0
  }
};

const satelliteBackupSlice = createSlice({
  name: 'satelliteBackup',
  initialState,
  reducers: {
    // Service status actions
    setServiceInitialized: (state, action) => {
      state.serviceInitialized = action.payload;
    },

    // Satellite mode actions
    deactivateSatelliteMode: (state, action) => {
      state.satelliteMode.active = false;
      state.satelliteMode.reason = action.payload?.reason || 'MANUAL_DEACTIVATION';
      state.satelliteMode.deactivatedAt = new Date().toISOString();
    },

    updateSatelliteMode: (state, action) => {
      const updates = action.payload;
      state.satelliteMode = { ...state.satelliteMode, ...updates };
    },

    // Provider management actions
    addSatelliteProvider: (state, action) => {
      const provider = action.payload;
      state.satelliteProviders[provider.id] = {
        ...provider,
        addedAt: new Date().toISOString(),
        status: 'AVAILABLE'
      };
    },

    updateProviderStatus: (state, action) => {
      const { providerId, status, signalStrength } = action.payload;
      if (state.satelliteProviders[providerId]) {
        state.satelliteProviders[providerId].status = status;
        state.satelliteProviders[providerId].signalStrength = signalStrength;
        state.satelliteProviders[providerId].lastUpdate = new Date().toISOString();
      }
      
      if (state.currentProvider === providerId) {
        state.signalMetrics.signalStrength = signalStrength || 0;
        state.signalMetrics.connectionQuality = status === 'CONNECTED' ? 'GOOD' : 'POOR';
      }
    },

    // GPS actions
    startGPSTracking: (state, action) => {
      state.gpsTracker.enabled = true;
      state.gpsTracker.status = 'ACQUIRING_SIGNAL';
    },

    stopGPSTracking: (state, action) => {
      state.gpsTracker.enabled = false;
      state.gpsTracker.status = 'DISABLED';
    },

    updateGPSLocation: (state, action) => {
      const { location, accuracy } = action.payload;
      state.gpsTracker.location = location;
      state.gpsTracker.accuracy = accuracy;
      state.gpsTracker.lastFix = new Date().toISOString();
      
      // Add to location history (keep last 100 locations)
      state.gpsTracker.locationHistory.push({
        ...location,
        accuracy,
        timestamp: new Date().toISOString()
      });
      
      if (state.gpsTracker.locationHistory.length > 100) {
        state.gpsTracker.locationHistory = state.gpsTracker.locationHistory.slice(-100);
      }
    },

    setGPSStatus: (state, action) => {
      state.gpsTracker.status = action.payload;
    },

    // Emergency beacon actions
    deactivateEmergencyBeacon: (state, action) => {
      state.emergencyBeacon.active = false;
      state.emergencyBeacon.beaconId = null;
    },

    updateBeaconBattery: (state, action) => {
      state.emergencyBeacon.batteryLevel = Math.max(0, Math.min(100, action.payload));
    },

    updateBeaconTransmission: (state, action) => {
      state.emergencyBeacon.lastTransmission = new Date().toISOString();
    },

    // Communication actions
    addCommunicationLog: (state, action) => {
      const logEntry = {
        id: `log_${Date.now()}`,
        ...action.payload,
        timestamp: new Date().toISOString()
      };
      
      state.communicationLog.unshift(logEntry);
      
      // Limit log size (keep last 500 entries)
      if (state.communicationLog.length > 500) {
        state.communicationLog = state.communicationLog.slice(0, 500);
      }
    },

    clearCommunicationLog: (state) => {
      state.communicationLog = [];
    },

    // Message management actions
    addPendingMessage: (state, action) => {
      const { messageId, message } = action.payload;
      state.pendingMessages[messageId] = {
        ...message,
        status: 'PENDING',
        queuedAt: new Date().toISOString()
      };
    },

    updateMessageStatus: (state, action) => {
      const { messageId, status, additionalInfo } = action.payload;
      
      // Update in pending messages
      if (state.pendingMessages[messageId]) {
        state.pendingMessages[messageId].status = status;
        state.pendingMessages[messageId].lastUpdate = new Date().toISOString();
        
        if (additionalInfo) {
          state.pendingMessages[messageId].additionalInfo = additionalInfo;
        }
      }
      
      // Move to appropriate collection based on status
      if (status === 'SENT') {
        state.emergencyMessages.sent[messageId] = state.pendingMessages[messageId];
        delete state.pendingMessages[messageId];
        state.statistics.totalMessagesSent += 1;
        state.statistics.successfulTransmissions += 1;
      } else if (status === 'FAILED') {
        state.emergencyMessages.failed[messageId] = state.pendingMessages[messageId];
        delete state.pendingMessages[messageId];
        state.statistics.failedTransmissions += 1;
      }
    },

    // Power management actions
    updatePowerSettings: (state, action) => {
      const { optimizationEnabled, lowPowerMode, transmitPower } = action.payload;
      
      if (optimizationEnabled !== undefined) {
        state.powerManagement.optimizationEnabled = optimizationEnabled;
      }
      
      if (lowPowerMode !== undefined) {
        state.powerManagement.lowPowerMode = lowPowerMode;
      }
      
      if (transmitPower !== undefined) {
        state.powerManagement.satelliteTransmitPower = transmitPower;
      }
    },

    // Signal metrics actions
    updateSignalMetrics: (state, action) => {
      const updates = action.payload;
      state.signalMetrics = { ...state.signalMetrics, ...updates };
      
      // Increment transmission count if applicable
      if (updates.transmissionCount !== undefined) {
        state.statistics.totalMessagesSent = updates.transmissionCount;
      }
    },

    // Emergency contact actions
    addEmergencyContact: (state, action) => {
      const contact = action.payload;
      state.emergencyContacts[contact.id] = {
        ...contact,
        addedAt: new Date().toISOString(),
        notifiedCount: 0
      };
    },

    updateContactNotified: (state, action) => {
      const { contactId, notified } = action.payload;
      if (state.emergencyContacts[contactId]) {
        if (notified) {
          state.emergencyContacts[contactId].notifiedCount += 1;
          state.emergencyContacts[contactId].lastNotified = new Date().toISOString();
        }
        state.emergencyContacts[contactId].status = notified ? 'NOTIFIED' : 'PENDING';
      }
    },

    // System health actions
    updateSystemHealth: (state, action) => {
      const { component, status } = action.payload;
      if (state.systemHealth[component] !== undefined) {
        state.systemHealth[component] = status;
        state.systemHealth.lastHealthCheck = new Date().toISOString();
      }
    },

    // Statistics actions
    updateStatistics: (state, action) => {
      const updates = action.payload;
      state.statistics = { ...state.statistics, ...updates };
    },

    // Reset state
    resetSatelliteBackupState: () => initialState
  },

  extraReducers: (builder) => {
    // Initialize satellite backup
    builder
      .addCase(initializeSatelliteBackup.pending, (state) => {
        state.serviceInitialized = false;
      })
      .addCase(initializeSatelliteBackup.fulfilled, (state, action) => {
        state.serviceInitialized = true;
        state.serviceVersion = action.payload.version;
        state.availableProviders = action.payload.availableProviders || [];
        state.systemHealth.gpsModule = action.payload.gpsStatus || 'UNKNOWN';
      })
      .addCase(initializeSatelliteBackup.rejected, (state) => {
        state.serviceInitialized = false;
        state.systemHealth.satelliteModem = 'ERROR';
      });

    // Activate satellite mode
    builder
      .addCase(activateSatelliteMode.pending, (state) => {
        state.satelliteMode.active = false;
      })
      .addCase(activateSatelliteMode.fulfilled, (state, action) => {
        const { reason, timestamp, gpsLocation, provider } = action.payload;
        state.satelliteMode.active = true;
        state.satelliteMode.reason = reason;
        state.satelliteMode.activatedAt = timestamp;
        state.satelliteMode.connectionAttempts = 0;
        
        if (gpsLocation) {
          state.gpsTracker.location = gpsLocation;
        }
        
        if (provider) {
          state.currentProvider = provider;
        }
      });

    // Send satellite emergency
    builder
      .addCase(sendSatelliteEmergency.fulfilled, (state, action) => {
        const { messageId, emergencyMessage, status } = action.payload;
        
        state.emergencyMessages.sent[messageId] = {
          ...emergencyMessage,
          status,
          sentAt: new Date().toISOString()
        };
        
        state.statistics.totalMessagesSent += 1;
        if (status === 'DELIVERED') {
          state.statistics.successfulTransmissions += 1;
        }
      });

    // Receive satellite message
    builder
      .addCase(receiveSatelliteMessage.fulfilled, (state, action) => {
        const { messageId, message } = action.payload;
        
        state.emergencyMessages.received[messageId] = {
          ...message,
          receivedAt: new Date().toISOString(),
          processed: true
        };
        
        state.statistics.totalMessagesReceived += 1;
      });

    // Update satellite status
    builder
      .addCase(updateSatelliteStatus.fulfilled, (state, action) => {
        const updates = action.payload;
        
        // Handle GPS status updates
        if (updates.gpsStatus) {
          state.gpsTracker.status = updates.gpsStatus;
        }
        
        // Handle location updates
        if (updates.location) {
          state.gpsTracker.location = updates.location;
        }
        
        // Handle satellite connection updates
        if (updates.satelliteConnected !== undefined) {
          state.systemHealth.satelliteModem = updates.satelliteConnected ? 'CONNECTED' : 'DISCONNECTED';
        }
        
        // Handle provider updates
        if (updates.provider) {
          state.currentProvider = updates.provider;
        }
        
        // Handle signal strength updates
        if (updates.signalStrength !== undefined) {
          state.signalMetrics.signalStrength = updates.signalStrength;
        }
      });

    // Connect satellite provider
    builder
      .addCase(connectSatelliteProvider.fulfilled, (state, action) => {
        const { providerId, providerInfo, connectionStatus } = action.payload;
        
        state.satelliteProviders[providerId] = {
          ...providerInfo,
          status: connectionStatus,
          connectedAt: new Date().toISOString()
        };
        
        state.currentProvider = providerId;
        state.systemHealth.satelliteModem = 'CONNECTED';
      });

    // Activate emergency beacon
    builder
      .addCase(activateEmergencyBeacon.fulfilled, (state, action) => {
        const { beaconId, frequency, transmissionInterval } = action.payload;
        
        state.emergencyBeacon.active = true;
        state.emergencyBeacon.beaconId = beaconId;
        state.emergencyBeacon.frequency = frequency;
        state.emergencyBeacon.transmissionInterval = transmissionInterval;
        state.emergencyBeacon.lastTransmission = new Date().toISOString();
        
        state.statistics.beaconActivations += 1;
        state.systemHealth.emergencyBeacon = 'ACTIVE';
      });
  }
});

// Export actions
export const {
  setServiceInitialized,
  deactivateSatelliteMode,
  updateSatelliteMode,
  addSatelliteProvider,
  updateProviderStatus,
  startGPSTracking,
  stopGPSTracking,
  updateGPSLocation,
  setGPSStatus,
  deactivateEmergencyBeacon,
  updateBeaconBattery,
  updateBeaconTransmission,
  addCommunicationLog,
  clearCommunicationLog,
  addPendingMessage,
  updateMessageStatus,
  updatePowerSettings,
  updateSignalMetrics,
  addEmergencyContact,
  updateContactNotified,
  updateSystemHealth,
  updateStatistics,
  resetSatelliteBackupState
} = satelliteBackupSlice.actions;

// Selectors
export const selectSatelliteBackupService = (state) => state.satelliteBackup.serviceInitialized;
export const selectSatelliteMode = (state) => state.satelliteBackup.satelliteMode;
export const selectCurrentProvider = (state) => state.satelliteBackup.currentProvider;
export const selectGPSTracker = (state) => state.satelliteBackup.gpsTracker;
export const selectEmergencyBeacon = (state) => state.satelliteBackup.emergencyBeacon;
export const selectCommunicationLog = (state) => state.satelliteBackup.communicationLog;
export const selectEmergencyMessages = (state) => state.satelliteBackup.emergencyMessages;
export const selectPowerManagement = (state) => state.satelliteBackup.powerManagement;
export const selectSignalMetrics = (state) => state.satelliteBackup.signalMetrics;
export const selectEmergencyContacts = (state) => state.satelliteBackup.emergencyContacts;
export const selectSystemHealth = (state) => state.satelliteBackup.systemHealth;
export const selectSatelliteStatistics = (state) => state.satelliteBackup.statistics;
export const selectSatelliteProviders = (state) => state.satelliteBackup.satelliteProviders;

export default satelliteBackupSlice.reducer;
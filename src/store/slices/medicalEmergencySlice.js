/**
 * Medical Emergency Redux Slice - Phase 4
 * State management for enhanced medical emergency services
 */

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// Async thunks for medical emergency operations
export const initializeMedicalEmergency = createAsyncThunk(
  'medicalEmergency/initialize',
  async (initialData) => {
    // Simulate async initialization
    await new Promise(resolve => setTimeout(resolve, 500));
    return initialData;
  }
);

export const updateMedicalProtocol = createAsyncThunk(
  'medicalEmergency/updateProtocol',
  async (protocolData) => {
    // Simulate protocol update
    await new Promise(resolve => setTimeout(resolve, 300));
    return protocolData;
  }
);

export const syncVitalSigns = createAsyncThunk(
  'medicalEmergency/syncVitalSigns',
  async (vitalsData) => {
    // Simulate vital signs sync
    await new Promise(resolve => setTimeout(resolve, 200));
    return vitalsData;
  }
);

export const notifyHealthcareProviders = createAsyncThunk(
  'medicalEmergency/notifyProviders',
  async (notificationData) => {
    // Simulate provider notification
    await new Promise(resolve => setTimeout(resolve, 800));
    return notificationData;
  }
);

export const contactEMTServices = createAsyncThunk(
  'medicalEmergency/contactEMT',
  async (emtData) => {
    // Simulate EMT contact
    await new Promise(resolve => setTimeout(resolve, 600));
    return emtData;
  }
);

export const medicalDataExchange = createAsyncThunk(
  'medicalEmergency/dataExchange',
  async (exchangeData) => {
    // Simulate medical data exchange
    await new Promise(resolve => setTimeout(resolve, 400));
    return exchangeData;
  }
);

export const generateMedicalReport = createAsyncThunk(
  'medicalEmergency/generateReport',
  async (reportData) => {
    // Simulate medical report generation
    await new Promise(resolve => setTimeout(resolve, 1200));
    return reportData;
  }
);

const initialState = {
  // Service status
  serviceInitialized: false,
  serviceVersion: null,
  supportedProtocols: [],

  // Active medical emergencies
  activeEmergencies: {},
  currentEmergencyId: null,

  // Medical protocols
  protocols: {},
  activeProtocol: null,
  protocolProgress: {},

  // Vital signs monitoring
  vitalSignsMonitoring: {
    active: false,
    currentVitals: {},
    vitalSignsHistory: [],
    alerts: []
  },

  // Healthcare providers
  healthcareProviders: {},
  notifiedProviders: {},
  providerResponses: {},

  // EMT services
  emtServices: {
    activeRequests: {},
    dispatchedUnits: {},
    communicationLog: []
  },

  // Medical data
  patientRecords: {},
  medicalReports: {},
  encryptedData: {},

  // Emergency statistics
  statistics: {
    totalEmergencies: 0,
    criticalEmergencies: 0,
    averageResponseTime: 0,
    successfulOutcomes: 0
  },

  // System status
  systemStatus: {
    lastUpdate: null,
    serviceHealth: 'UNKNOWN',
    connectivityStatus: 'UNKNOWN',
    backupSystemsActive: false
  }
};

const medicalEmergencySlice = createSlice({
  name: 'medicalEmergency',
  initialState,
  reducers: {
    // Service status actions
    setServiceInitialized: (state, action) => {
      state.serviceInitialized = action.payload;
    },

    // Emergency management actions
    activateEmergency: (state, action) => {
      const { emergencyId, emergencyType, patientInfo, location } = action.payload;
      state.activeEmergencies[emergencyId] = {
        id: emergencyId,
        type: emergencyType,
        patientInfo,
        location,
        status: 'ACTIVE',
        activatedAt: new Date().toISOString(),
        priority: 'NORMAL'
      };
      state.currentEmergencyId = emergencyId;
      state.statistics.totalEmergencies += 1;
    },

    updateEmergencyStatus: (state, action) => {
      const { emergencyId, status, additionalInfo } = action.payload;
      if (state.activeEmergencies[emergencyId]) {
        state.activeEmergencies[emergencyId].status = status;
        state.activeEmergencies[emergencyId].lastUpdate = new Date().toISOString();
        
        if (additionalInfo) {
          state.activeEmergencies[emergencyId].additionalInfo = additionalInfo;
        }
      }
    },

    resolveEmergency: (state, action) => {
      const { emergencyId, outcome, duration } = action.payload;
      if (state.activeEmergencies[emergencyId]) {
        state.activeEmergencies[emergencyId].status = 'RESOLVED';
        state.activeEmergencies[emergencyId].outcome = outcome;
        state.activeEmergencies[emergencyId].resolvedAt = new Date().toISOString();
        state.activeEmergencies[emergencyId].duration = duration;
        
        // Update statistics
        if (outcome === 'SUCCESS') {
          state.statistics.successfulOutcomes += 1;
        }
        
        // Clear current emergency if this was the active one
        if (state.currentEmergencyId === emergencyId) {
          state.currentEmergencyId = null;
        }
      }
    },

    // Protocol management actions
    setActiveProtocol: (state, action) => {
      const { emergencyId, protocol } = action.payload;
      state.activeProtocol = protocol;
      state.protocolProgress[emergencyId] = {
        currentStep: 0,
        totalSteps: protocol.steps?.length || 0,
        completedSteps: [],
        startedAt: new Date().toISOString()
      };
    },

    updateProtocolProgress: (state, action) => {
      const { emergencyId, stepIndex, completed } = action.payload;
      if (state.protocolProgress[emergencyId]) {
        if (completed && !state.protocolProgress[emergencyId].completedSteps.includes(stepIndex)) {
          state.protocolProgress[emergencyId].completedSteps.push(stepIndex);
          state.protocolProgress[emergencyId].currentStep = Math.max(
            state.protocolProgress[emergencyId].currentStep,
            stepIndex + 1
          );
        }
      }
    },

    // Vital signs actions
    setVitalSignsMonitoring: (state, action) => {
      const { active } = action.payload;
      state.vitalSignsMonitoring.active = active;
      
      if (active) {
        state.vitalSignsMonitoring.lastStarted = new Date().toISOString();
      }
    },

    addVitalSignsAlert: (state, action) => {
      const { type, message, severity, vitalSign } = action.payload;
      state.vitalSignsMonitoring.alerts.push({
        id: `alert_${Date.now()}`,
        type,
        message,
        severity,
        vitalSign,
        timestamp: new Date().toISOString(),
        acknowledged: false
      });
    },

    acknowledgeAlert: (state, action) => {
      const { alertId } = action.payload;
      const alert = state.vitalSignsMonitoring.alerts.find(a => a.id === alertId);
      if (alert) {
        alert.acknowledged = true;
        alert.acknowledgedAt = new Date().toISOString();
      }
    },

    // Provider management actions
    addHealthcareProvider: (state, action) => {
      const provider = action.payload;
      state.healthcareProviders[provider.id] = {
        ...provider,
        addedAt: new Date().toISOString(),
        status: 'AVAILABLE'
      };
    },

    updateProviderStatus: (state, action) => {
      const { providerId, status, additionalInfo } = action.payload;
      if (state.healthcareProviders[providerId]) {
        state.healthcareProviders[providerId].status = status;
        state.healthcareProviders[providerId].lastUpdate = new Date().toISOString();
        
        if (additionalInfo) {
          state.healthcareProviders[providerId].additionalInfo = additionalInfo;
        }
      }
    },

    // EMT actions
    dispatchEMTUnit: (state, action) => {
      const { requestId, unit, estimatedArrival } = action.payload;
      state.emtServices.dispatchedUnits[requestId] = {
        unit,
        dispatchedAt: new Date().toISOString(),
        estimatedArrival,
        status: 'EN_ROUTE'
      };
    },

    updateEMTStatus: (state, action) => {
      const { requestId, status, location } = action.payload;
      if (state.emtServices.dispatchedUnits[requestId]) {
        state.emtServices.dispatchedUnits[requestId].status = status;
        state.emtServices.dispatchedUnits[requestId].lastUpdate = new Date().toISOString();
        
        if (location) {
          state.emtServices.dispatchedUnits[requestId].currentLocation = location;
        }
      }
    },

    addEMTCommunication: (state, action) => {
      const { requestId, message, type, sender } = action.payload;
      state.emtServices.communicationLog.push({
        id: `com_${Date.now()}`,
        requestId,
        message,
        type,
        sender,
        timestamp: new Date().toISOString()
      });
    },

    // System status actions
    updateSystemStatus: (state, action) => {
      const { health, connectivity, backupSystems } = action.payload;
      state.systemStatus.serviceHealth = health;
      state.systemStatus.connectivityStatus = connectivity;
      state.systemStatus.backupSystemsActive = backupSystems;
      state.systemStatus.lastUpdate = new Date().toISOString();
    },

    // Patient record actions
    updatePatientRecord: (state, action) => {
      const { patientId, recordData } = action.payload;
      state.patientRecords[patientId] = {
        ...state.patientRecords[patientId],
        ...recordData,
        lastUpdate: new Date().toISOString()
      };
    },

    // Statistics actions
    updateStatistics: (state, action) => {
      const updates = action.payload;
      state.statistics = { ...state.statistics, ...updates };
    },

    // Reset state
    resetMedicalEmergencyState: () => initialState
  },

  extraReducers: (builder) => {
    // Initialize medical emergency
    builder
      .addCase(initializeMedicalEmergency.pending, (state) => {
        state.serviceInitialized = false;
      })
      .addCase(initializeMedicalEmergency.fulfilled, (state, action) => {
        state.serviceInitialized = true;
        state.serviceVersion = action.payload.version;
        state.supportedProtocols = action.payload.supportedProtocols || [];
        state.systemStatus.lastUpdate = new Date().toISOString();
      })
      .addCase(initializeMedicalEmergency.rejected, (state) => {
        state.serviceInitialized = false;
        state.systemStatus.serviceHealth = 'ERROR';
      });

    // Update medical protocol
    builder
      .addCase(updateMedicalProtocol.pending, (state) => {
        // Handle pending state
      })
      .addCase(updateMedicalProtocol.fulfilled, (state, action) => {
        const { requestId, emergencyType, protocol, patientInfo, location, status } = action.payload;
        
        // Store protocol
        state.protocols[requestId] = protocol;
        
        // Update emergency if exists or create new
        if (!state.activeEmergencies[requestId]) {
          state.activeEmergencies[requestId] = {
            id: requestId,
            type: emergencyType,
            patientInfo,
            location,
            status,
            activatedAt: new Date().toISOString()
          };
          state.currentEmergencyId = requestId;
        }
      });

    // Sync vital signs
    builder
      .addCase(syncVitalSigns.fulfilled, (state, action) => {
        const { requestId, vitalSigns } = action.payload;
        
        // Update current vitals
        state.vitalSignsMonitoring.currentVitals = vitalSigns;
        state.vitalSignsMonitoring.lastUpdate = new Date().toISOString();
        
        // Add to history (keep last 50 readings)
        state.vitalSignsMonitoring.vitalSignsHistory.push({
          ...vitalSigns,
          requestId,
          timestamp: new Date().toISOString()
        });
        
        // Limit history size
        if (state.vitalSignsMonitoring.vitalSignsHistory.length > 50) {
          state.vitalSignsMonitoring.vitalSignsHistory = 
            state.vitalSignsMonitoring.vitalSignsHistory.slice(-50);
        }
      });

    // Notify healthcare providers
    builder
      .addCase(notifyHealthcareProviders.fulfilled, (state, action) => {
        const { requestId, provider, notificationTime } = action.payload;
        state.notifiedProviders[requestId] = state.notifiedProviders[requestId] || [];
        state.notifiedProviders[requestId].push({
          ...provider,
          notificationTime
        });
      });

    // Contact EMT services
    builder
      .addCase(contactEMTServices.fulfilled, (state, action) => {
        const { requestId, emtUnit, dispatchedAt } = action.payload;
        state.emtServices.activeRequests[requestId] = {
          emtUnit,
          dispatchedAt,
          status: 'DISPATCHED'
        };
      });

    // Medical data exchange
    builder
      .addCase(medicalDataExchange.fulfilled, (state, action) => {
        const { requestId, provider, message, timestamp } = action.payload;
        state.providerResponses[requestId] = state.providerResponses[requestId] || [];
        state.providerResponses[requestId].push({
          provider,
          message,
          timestamp
        });
      });

    // Generate medical report
    builder
      .addCase(generateMedicalReport.fulfilled, (state, action) => {
        const { reportId, reportData } = action.payload;
        state.medicalReports[reportId] = {
          ...reportData,
          generatedAt: new Date().toISOString(),
          status: 'COMPLETED'
        };
      });
  }
});

// Export actions
export const {
  setServiceInitialized,
  activateEmergency,
  updateEmergencyStatus,
  resolveEmergency,
  setActiveProtocol,
  updateProtocolProgress,
  setVitalSignsMonitoring,
  addVitalSignsAlert,
  acknowledgeAlert,
  addHealthcareProvider,
  updateProviderStatus,
  dispatchEMTUnit,
  updateEMTStatus,
  addEMTCommunication,
  updateSystemStatus,
  updatePatientRecord,
  updateStatistics,
  resetMedicalEmergencyState
} = medicalEmergencySlice.actions;

// Selectors
export const selectMedicalEmergencyService = (state) => state.medicalEmergency.serviceInitialized;
export const selectActiveEmergencies = (state) => state.medicalEmergency.activeEmergencies;
export const selectCurrentEmergency = (state) => {
  const currentId = state.medicalEmergency.currentEmergencyId;
  return currentId ? state.medicalEmergency.activeEmergencies[currentId] : null;
};
export const selectVitalSignsMonitoring = (state) => state.medicalEmergency.vitalSignsMonitoring;
export const selectHealthcareProviders = (state) => state.medicalEmergency.healthcareProviders;
export const selectEMTServices = (state) => state.medicalEmergency.emtServices;
export const selectMedicalEmergencyStatistics = (state) => state.medicalEmergency.statistics;
export const selectSystemStatus = (state) => state.medicalEmergency.systemStatus;
export const selectActiveProtocol = (state) => state.medicalEmergency.activeProtocol;
export const selectProtocolProgress = (state) => state.medicalEmergency.protocolProgress;

export default medicalEmergencySlice.reducer;
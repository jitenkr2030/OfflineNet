import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../../constants/config';

// Async thunks
export const sendSOS = createAsyncThunk(
  'emergency/sendSOS',
  async ({ message, location }, { getState, dispatch }) => {
    const userId = getState().user.currentUser?.id;
    const username = getState().user.currentUser?.username;
    
    const emergencyData = {
      id: uuidv4(),
      type: 'SOS',
      senderId: userId,
      senderName: username,
      message: message || 'EMERGENCY - Help needed!',
      location: {
        latitude: location?.latitude || 0,
        longitude: location?.longitude || 0,
        accuracy: location?.accuracy || 0,
      },
      timestamp: Date.now(),
      hopCount: 0,
      status: 'sending',
      recipients: [], // Will be filled by mesh service
    };

    // Store in local database
    await storeEmergencyMessage(emergencyData);
    
    // Broadcast via mesh network
    await broadcastEmergency(emergencyData);
    
    return emergencyData;
  }
);

export const relayEmergency = createAsyncThunk(
  'emergency/relayEmergency',
  async ({ emergencyData, hopCount }, { dispatch }) => {
    if (hopCount >= config.EMERGENCY_RELAY_LIMIT) {
      return null; // Don't relay beyond limit
    }

    const relayedData = {
      ...emergencyData,
      hopCount: hopCount + 1,
      relayedAt: Date.now(),
    };

    // Verify authenticity before relaying
    const isValid = await verifyEmergency(emergencyData);
    if (!isValid) {
      throw new Error('Invalid emergency message');
    }

    // Store relayed message
    await storeEmergencyMessage(relayedData);
    
    // Continue mesh relay
    await continueEmergencyRelay(relayedData);
    
    return relayedData;
  }
);

export const respondToEmergency = createAsyncThunk(
  'emergency/respondToEmergency',
  async ({ emergencyId, responseType, location }, { getState }) => {
    const userId = getState().user.currentUser?.id;
    
    const response = {
      id: uuidv4(),
      emergencyId,
      responderId: userId,
      responseType, // 'help', 'acknowledged', 'not_available'
      location,
      timestamp: Date.now(),
    };

    await storeEmergencyResponse(response);
    await sendEmergencyResponse(response);
    
    return response;
  }
);

export const loadEmergencyHistory = createAsyncThunk(
  'emergency/loadHistory',
  async () => {
    const emergencies = await getEmergencyHistory();
    return emergencies;
  }
);

export const clearEmergencyHistory = createAsyncThunk(
  'emergency/clearHistory',
  async () => {
    await clearEmergencyData();
    return [];
  }
);

const emergencySlice = createSlice({
  name: 'emergency',
  initialState: {
    currentEmergency: null,
    emergencyHistory: [],
    responses: [],
    nearbyEmergencies: [],
    activeRelays: [],
    isEmergencyActive: false,
    emergencyContacts: [],
    responseStatus: {
      help: 0,
      acknowledged: 0,
      notAvailable: 0,
    },
    locationTracking: {
      isEnabled: false,
      intervalId: null,
      lastUpdate: null,
    },
    error: null,
  },
  reducers: {
    updateCurrentEmergency: (state, action) => {
      state.currentEmergency = action.payload;
      state.isEmergencyActive = true;
    },
    addNearbyEmergency: (state, action) => {
      const emergency = action.payload;
      const existingIndex = state.nearbyEmergencies.findIndex(e => e.id === emergency.id);
      
      if (existingIndex >= 0) {
        state.nearbyEmergencies[existingIndex] = emergency;
      } else {
        state.nearbyEmergencies.push(emergency);
      }
    },
    removeNearbyEmergency: (state, action) => {
      const emergencyId = action.payload;
      state.nearbyEmergencies = state.nearbyEmergencies.filter(e => e.id !== emergencyId);
    },
    updateResponseStatus: (state, action) => {
      const { emergencyId, responseType } = action.payload;
      
      // Update response counts
      if (responseType in state.responseStatus) {
        state.responseStatus[responseType]++;
      }
      
      // Add to responses array
      state.responses.push({
        id: uuidv4(),
        emergencyId,
        responseType,
        timestamp: Date.now(),
      });
    },
    startLocationTracking: (state) => {
      state.locationTracking.isEnabled = true;
      state.locationTracking.lastUpdate = Date.now();
    },
    stopLocationTracking: (state) => {
      state.locationTracking.isEnabled = false;
      state.locationTracking.intervalId = null;
    },
    updateLocationTracking: (state, action) => {
      state.locationTracking.lastUpdate = Date.now();
    },
    addEmergencyContact: (state, action) => {
      const contact = action.payload;
      if (!state.emergencyContacts.find(c => c.id === contact.id)) {
        state.emergencyContacts.push(contact);
      }
    },
    removeEmergencyContact: (state, action) => {
      const contactId = action.payload;
      state.emergencyContacts = state.emergencyContacts.filter(c => c.id !== contactId);
    },
    dismissEmergency: (state) => {
      state.currentEmergency = null;
      state.isEmergencyActive = false;
      state.responseStatus = {
        help: 0,
        acknowledged: 0,
        notAvailable: 0,
      };
    },
    addActiveRelay: (state, action) => {
      const relay = action.payload;
      state.activeRelays.push(relay);
    },
    removeActiveRelay: (state, action) => {
      const relayId = action.payload;
      state.activeRelays = state.activeRelays.filter(r => r.id !== relayId);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendSOS.pending, (state) => {
        state.error = null;
      })
      .addCase(sendSOS.fulfilled, (state, action) => {
        state.currentEmergency = action.payload;
        state.isEmergencyActive = true;
        state.emergencyHistory.unshift(action.payload);
        
        // Limit history size
        if (state.emergencyHistory.length > 100) {
          state.emergencyHistory = state.emergencyHistory.slice(0, 100);
        }
      })
      .addCase(sendSOS.rejected, (state, action) => {
        state.error = action.error.message;
      })
      .addCase(relayEmergency.fulfilled, (state, action) => {
        const relayedData = action.payload;
        if (relayedData) {
          state.activeRelays.push({
            id: uuidv4(),
            emergencyId: relayedData.id,
            hopCount: relayedData.hopCount,
            createdAt: Date.now(),
          });
        }
      })
      .addCase(relayEmergency.rejected, (state, action) => {
        state.error = action.error.message;
      })
      .addCase(respondToEmergency.fulfilled, (state, action) => {
        const response = action.payload;
        state.responses.push(response);
        
        // Update response status
        if (response.responseType in state.responseStatus) {
          state.responseStatus[response.responseType]++;
        }
      })
      .addCase(loadEmergencyHistory.fulfilled, (state, action) => {
        state.emergencyHistory = action.payload;
      })
      .addCase(clearEmergencyHistory.fulfilled, (state) => {
        state.emergencyHistory = [];
        state.responses = [];
        state.nearbyEmergencies = [];
      });
  },
});

export const {
  updateCurrentEmergency,
  addNearbyEmergency,
  removeNearbyEmergency,
  updateResponseStatus,
  startLocationTracking,
  stopLocationTracking,
  updateLocationTracking,
  addEmergencyContact,
  removeEmergencyContact,
  dismissEmergency,
  addActiveRelay,
  removeActiveRelay,
} = emergencySlice.actions;

export default emergencySlice.reducer;

// Helper functions
async function storeEmergencyMessage(emergencyData) {
  // Store emergency in local database
  return new Promise((resolve, reject) => {
    const db = SQLite.openDatabase('offlinenet.db');
    db.transaction((tx) => {
      tx.executeSql(
        `INSERT INTO emergency_messages 
         (id, sender_id, location_lat, location_lng, location_accuracy, message, created_at, hop_count)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          emergencyData.id,
          emergencyData.senderId,
          emergencyData.location.latitude,
          emergencyData.location.longitude,
          emergencyData.location.accuracy,
          emergencyData.message,
          emergencyData.timestamp,
          emergencyData.hopCount,
        ],
        () => resolve(),
        (_, error) => reject(error)
      );
    });
  });
}

async function broadcastEmergency(emergencyData) {
  // This would integrate with the mesh networking service
  console.log('Broadcasting emergency via mesh network:', emergencyData);
  return true;
}

async function verifyEmergency(emergencyData) {
  // Verify emergency message authenticity
  // This would check signatures, timestamps, etc.
  return true;
}

async function continueEmergencyRelay(relayedData) {
  // Continue relaying through mesh network
  console.log('Continuing emergency relay:', relayedData);
  return true;
}

async function storeEmergencyResponse(response) {
  // Store emergency response
  return true;
}

async function sendEmergencyResponse(response) {
  // Send response via mesh network
  return true;
}

async function getEmergencyHistory() {
  // Retrieve emergency history from database
  return [];
}

async function clearEmergencyData() {
  // Clear all emergency data from database
  return true;
}
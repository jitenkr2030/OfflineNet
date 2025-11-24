import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { config } from '../../constants/config';

// Async thunks
export const initializeMesh = createAsyncThunk(
  'mesh/initialize',
  async (_, { rejectWithValue }) => {
    try {
      // This would integrate with the actual mesh networking service
      const isInitialized = await initializeMeshNetworking();
      return { isConnected: isInitialized };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const scanForDevices = createAsyncThunk(
  'mesh/scanDevices',
  async () => {
    const devices = await scanForNearbyDevices();
    return devices;
  }
);

export const connectToDevice = createAsyncThunk(
  'mesh/connectToDevice',
  async (deviceId, { getState }) => {
    const { mesh } = getState();
    const isConnected = await establishConnection(deviceId);
    
    if (isConnected) {
      const device = mesh.discoveredDevices.find(d => d.id === deviceId);
      return {
        device,
        connection: {
          deviceId,
          connectedAt: Date.now(),
          isActive: true,
          batteryLevel: device?.batteryLevel || 0,
          reliability: 1.0,
        }
      };
    }
    
    throw new Error(`Failed to connect to device ${deviceId}`);
  }
);

export const disconnectDevice = createAsyncThunk(
  'mesh/disconnectDevice',
  async (deviceId, { getState }) => {
    await closeConnection(deviceId);
    
    const { mesh } = getState();
    const updatedConnections = mesh.connections.filter(
      conn => conn.deviceId !== deviceId
    );
    
    return updatedConnections;
  }
);

const meshSlice = createSlice({
  name: 'mesh',
  initialState: {
    isConnected: false,
    isScanning: false,
    discoveredDevices: [],
    connections: [],
    messages: [],
    networkStats: {
      totalDevices: 0,
      activeConnections: 0,
      messagesSent: 0,
      messagesReceived: 0,
      networkRange: 0,
      batteryLevel: 100,
    },
    error: null,
  },
  reducers: {
    updateDeviceLocation: (state, action) => {
      const { deviceId, location } = action.payload;
      const device = state.discoveredDevices.find(d => d.id === deviceId);
      if (device) {
        device.location = location;
        device.lastSeen = Date.now();
      }
    },
    updateNetworkStats: (state, action) => {
      state.networkStats = {
        ...state.networkStats,
        ...action.payload,
      };
    },
    addDiscoveredDevice: (state, action) => {
      const device = action.payload;
      const existingIndex = state.discoveredDevices.findIndex(d => d.id === device.id);
      
      if (existingIndex >= 0) {
        // Update existing device
        state.discoveredDevices[existingIndex] = {
          ...state.discoveredDevices[existingIndex],
          ...device,
          lastSeen: Date.now(),
        };
      } else {
        // Add new device
        state.discoveredDevices.push({
          ...device,
          lastSeen: Date.now(),
        });
      }
    },
    removeDiscoveredDevice: (state, action) => {
      const deviceId = action.payload;
      state.discoveredDevices = state.discoveredDevices.filter(
        d => d.id !== deviceId
      );
    },
    addMessage: (state, action) => {
      const message = action.payload;
      state.messages.push({
        ...message,
        id: require('uuid').v4(),
        timestamp: Date.now(),
      });
      
      // Keep only recent messages to prevent memory issues
      if (state.messages.length > config.MAX_MESSAGES_PER_CONVERSATION) {
        state.messages = state.messages.slice(-config.MAX_MESSAGES_PER_CONVERSATION);
      }
    },
    updateMessageStatus: (state, action) => {
      const { messageId, status } = action.payload;
      const message = state.messages.find(m => m.id === messageId);
      if (message) {
        message.status = status;
        message.deliveredAt = status === 'delivered' ? Date.now() : message.deliveredAt;
      }
    },
    updateDeviceBattery: (state, action) => {
      const { deviceId, batteryLevel } = action.payload;
      const device = state.discoveredDevices.find(d => d.id === deviceId);
      if (device) {
        device.batteryLevel = batteryLevel;
      }
      
      // Update connection battery level
      const connection = state.connections.find(c => c.deviceId === deviceId);
      if (connection) {
        connection.batteryLevel = batteryLevel;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initializeMesh.pending, (state) => {
        state.error = null;
      })
      .addCase(initializeMesh.fulfilled, (state, action) => {
        state.isConnected = action.payload.isConnected;
      })
      .addCase(initializeMesh.rejected, (state, action) => {
        state.error = action.payload || action.error.message;
        state.isConnected = false;
      })
      .addCase(scanForDevices.pending, (state) => {
        state.isScanning = true;
      })
      .addCase(scanForDevices.fulfilled, (state, action) => {
        state.discoveredDevices = action.payload;
        state.isScanning = false;
        state.networkStats.totalDevices = action.payload.length;
      })
      .addCase(scanForDevices.rejected, (state, action) => {
        state.error = action.error.message;
        state.isScanning = false;
      })
      .addCase(connectToDevice.fulfilled, (state, action) => {
        const { device, connection } = action.payload;
        
        // Add device to discovered if not already there
        const existingDeviceIndex = state.discoveredDevices.findIndex(d => d.id === device.id);
        if (existingDeviceIndex >= 0) {
          state.discoveredDevices[existingDeviceIndex] = device;
        } else {
          state.discoveredDevices.push(device);
        }
        
        // Add or update connection
        const existingConnectionIndex = state.connections.findIndex(
          c => c.deviceId === connection.deviceId
        );
        if (existingConnectionIndex >= 0) {
          state.connections[existingConnectionIndex] = connection;
        } else {
          state.connections.push(connection);
        }
        
        state.networkStats.activeConnections = state.connections.length;
      })
      .addCase(disconnectDevice.fulfilled, (state, action) => {
        state.connections = action.payload;
        state.networkStats.activeConnections = action.payload.length;
      });
  },
});

export const {
  updateDeviceLocation,
  updateNetworkStats,
  addDiscoveredDevice,
  removeDiscoveredDevice,
  addMessage,
  updateMessageStatus,
  updateDeviceBattery,
} = meshSlice.actions;

export default meshSlice.reducer;

// Placeholder functions - these would integrate with actual mesh networking libraries
async function initializeMeshNetworking() {
  // Initialize Bluetooth LE and WiFi Direct
  return true;
}

async function scanForNearbyDevices() {
  // Scan for nearby devices using Bluetooth LE
  return [
    {
      id: 'device_1',
      name: 'Phone_001',
      rssi: -50,
      batteryLevel: 85,
      lastSeen: Date.now(),
    },
    {
      id: 'device_2', 
      name: 'Phone_002',
      rssi: -65,
      batteryLevel: 62,
      lastSeen: Date.now(),
    },
  ];
}

async function establishConnection(deviceId) {
  // Establish connection to device
  return true;
}

async function closeConnection(deviceId) {
  // Close connection to device
  return true;
}
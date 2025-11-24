import { BleManager, Device } from 'react-native-ble-plx';
import NetInfo from '@react-native-community/netinfo';
import { Platform, PermissionsAndroid } from 'react-native';
import { Store } from '@reduxjs/toolkit';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../constants/config';
import { addMessage, updateMessageStatus } from '../store/slices/messagesSlice';
import { 
  addDiscoveredDevice, 
  addMessage as addMeshMessage,
  updateNetworkStats 
} from '../store/slices/meshSlice';
import { 
  setIncomingCall,
  addVoiceMessage,
  updateCallParticipants
} from '../store/slices/voiceCallSlice';

class MeshNetworkingService {
  constructor() {
    this.bleManager = new BleManager();
    this.isInitialized = false;
    this.isScanning = false;
    this.connectedDevices = new Map();
    this.discoveredDevices = new Map();
    this.messageQueue = [];
    this.store = Store.getState();
    this.networkInterfaces = {
      ble: null,
      wifiDirect: null,
    };
    this.discoveryInterval = null;
    this.messageProcessingInterval = null;
  }

  async initialize() {
    try {
      console.log('Initializing Mesh Networking Service...');
      
      // Request permissions
      await this.requestPermissions();
      
      // Initialize Bluetooth LE
      await this.initializeBluetoothLE();
      
      // Initialize WiFi Direct (if available)
      await this.initializeWiFiDirect();
      
      // Start discovery
      this.startDeviceDiscovery();
      
      // Start message processing
      this.startMessageProcessing();
      
      // Monitor network state
      this.monitorNetworkState();
      
      this.isInitialized = true;
      console.log('Mesh Networking Service initialized successfully');
      
      return true;
    } catch (error) {
      console.error('Failed to initialize Mesh Networking Service:', error);
      throw error;
    }
  }

  async requestPermissions() {
    const permissions = [];
    
    if (Platform.OS === 'android') {
      // Android permissions
      permissions.push(
        PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION),
        PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.BLUETOOTH),
        PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADMIN),
        PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_WIFI_STATE),
        PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CHANGE_WIFI_STATE),
      );
    } else {
      // iOS permissions - would be handled in Info.plist
      permissions.push(Promise.resolve(true));
    }
    
    await Promise.all(permissions);
  }

  async initializeBluetoothLE() {
    return new Promise((resolve, reject) => {
      this.bleManager.addListener('BleManagerStopScan', () => {
        console.log('BLE scanning stopped');
      });
      
      this.bleManager.addListener('BleManagerDiscoverPeripheral', (device) => {
        this.handleDiscoveredDevice(device);
      });
      
      this.bleManager.addListener('BleManagerConnectPeripheral', (deviceId, status) => {
        if (status) {
          console.log(`Connected to device: ${deviceId}`);
          this.handleDeviceConnected(deviceId);
        } else {
          console.log(`Failed to connect to device: ${deviceId}`);
          this.handleDeviceDisconnected(deviceId);
        }
      });
      
      this.bleManager.addListener('BleManagerDisconnectPeripheral', (deviceId) => {
        console.log(`Device disconnected: ${deviceId}`);
        this.handleDeviceDisconnected(deviceId);
      });
      
      // Start with Bluetooth state check
      this.bleManager.checkState().then(state => {
        console.log('Bluetooth state:', state);
        if (state === 'PoweredOn') {
          resolve();
        } else {
          reject(new Error(`Bluetooth not available: ${state}`));
        }
      }).catch(reject);
    });
  }

  async initializeWiFiDirect() {
    // WiFi Direct initialization would go here
    // This is a placeholder for the WiFi Direct implementation
    console.log('WiFi Direct initialization (placeholder)');
    return true;
  }

  startDeviceDiscovery() {
    if (this.isScanning) return;
    
    this.isScanning = true;
    console.log('Starting device discovery...');
    
    // Start BLE scanning
    this.bleManager.scan([], config.MESH_DISCOVERY_INTERVAL, true);
    
    // Auto-stop scanning after interval
    setTimeout(() => {
      this.stopDeviceDiscovery();
    }, config.MESH_DISCOVERY_INTERVAL);
  }

  stopDeviceDiscovery() {
    if (!this.isScanning) return;
    
    this.isScanning = false;
    console.log('Stopping device discovery...');
    
    this.bleManager.stopScan();
    
    // Schedule next discovery
    setTimeout(() => {
      this.startDeviceDiscovery();
    }, config.MESH_DISCOVERY_INTERVAL);
  }

  handleDiscoveredDevice(device) {
    if (!device.name || !device.id) return;
    
    // Check if it's an OfflineNet device
    const isOfflineNetDevice = device.name?.includes('OfflineNet') || 
                              device.manufacturerData?.includes('OfflineNet');
    
    if (isOfflineNetDevice) {
      const deviceInfo = {
        id: device.id,
        name: device.name,
        rssi: device.rssi,
        connected: false,
        batteryLevel: 100, // Default, would be obtained from device data
        lastSeen: Date.now(),
        networkAddress: device.address,
      };
      
      this.discoveredDevices.set(device.id, deviceInfo);
      
      // Add to Redux store
      this.store.dispatch(addDiscoveredDevice(deviceInfo));
      
      // Auto-connect to new devices
      if (this.connectedDevices.size < config.MAX_CONCURRENT_CONNECTIONS) {
        this.connectToDevice(device.id);
      }
    }
  }

  async connectToDevice(deviceId) {
    try {
      console.log(`Connecting to device: ${deviceId}`);
      
      const device = this.discoveredDevices.get(deviceId);
      if (!device) {
        throw new Error('Device not found in discovery list');
      }
      
      // Connect via Bluetooth LE
      await this.bleManager.connect(deviceId);
      
      // Discover services and characteristics
      const connectedDevice = await this.bleManager.retrieveServices(deviceId);
      
      // Store connection
      this.connectedDevices.set(deviceId, {
        ...device,
        connected: true,
        connectedAt: Date.now(),
        services: connectedDevice.services,
        characteristics: connectedDevice.characteristics,
      });
      
      console.log(`Successfully connected to device: ${deviceId}`);
      
    } catch (error) {
      console.error(`Failed to connect to device ${deviceId}:`, error);
      throw error;
    }
  }

  handleDeviceConnected(deviceId) {
    const device = this.connectedDevices.get(deviceId);
    if (device) {
      device.connected = true;
      device.connectedAt = Date.now();
    }
  }

  handleDeviceDisconnected(deviceId) {
    this.connectedDevices.delete(deviceId);
    
    // Update discovery list
    const device = this.discoveredDevices.get(deviceId);
    if (device) {
      device.connected = false;
    }
  }

  async sendMessage(message, targetDeviceId = null) {
    try {
      const messageData = {
        ...message,
        id: message.id || uuidv4(),
        timestamp: Date.now(),
        sender: this.store.getState().user.currentUser?.id,
      };
      
      if (targetDeviceId) {
        // Direct message to specific device
        await this.sendDirectMessage(messageData, targetDeviceId);
      } else {
        // Broadcast to all connected devices
        await this.broadcastMessage(messageData);
      }
      
      // Add to mesh message store for routing
      this.store.dispatch(addMeshMessage(messageData));
      
      return messageData;
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }

  async sendDirectMessage(message, targetDeviceId) {
    const device = this.connectedDevices.get(targetDeviceId);
    if (!device || !device.connected) {
      throw new Error('Device not connected');
    }
    
    // Send via Bluetooth LE
    const messageString = JSON.stringify(message);
    const characteristicUUID = '12345678-1234-1234-1234-123456789012'; // OfflineNet message characteristic
    
    await this.bleManager.write(
      targetDeviceId,
      '12345678-1234-1234-1234-123456789011', // Service UUID
      characteristicUUID,
      this.stringToBytes(messageString)
    );
    
    console.log(`Message sent directly to ${targetDeviceId}`);
  }

  async broadcastMessage(message) {
    const messageString = JSON.stringify(message);
    const characteristicUUID = '12345678-1234-1234-1234-123456789012';
    
    // Send to all connected devices
    const sendPromises = [];
    
    for (const [deviceId, device] of this.connectedDevices) {
      if (device.connected) {
        const sendPromise = this.bleManager.write(
          deviceId,
          '12345678-1234-1234-1234-123456789011',
          characteristicUUID,
          this.stringToBytes(messageString)
        ).catch(error => {
          console.error(`Failed to send to ${deviceId}:`, error);
          return null;
        });
        
        sendPromises.push(sendPromise);
      }
    }
    
    await Promise.all(sendPromises);
    console.log(`Message broadcasted to ${this.connectedDevices.size} devices`);
  }

  async handleIncomingMessage(deviceId, messageString) {
    try {
      const message = JSON.parse(messageString);
      
      // Route based on message type
      switch (message.type) {
        case 'chat':
          this.store.dispatch(addMessage(message));
          break;
        case 'emergency':
          // Handle emergency message
          console.log('Emergency message received:', message);
          break;
        case 'file_transfer':
          // Handle file transfer
          console.log('File transfer received:', message);
          break;
        case 'location':
          // Handle location update
          console.log('Location update received:', message);
          break;
        // ===========================
        // CALL AND VOICE MESSAGE HANDLING
        // ===========================
        case 'CALL_INITIATE':
          // Handle incoming call initiation
          console.log('Incoming call from:', message.targetUserId);
          this.store.dispatch(setIncomingCall({
            id: message.callId,
            initiator: deviceId,
            callType: message.callType,
            timestamp: message.timestamp,
            status: 'incoming'
          }));
          break;
          
        case 'CALL_ANSWER':
          // Handle call answer notification
          console.log('Call answered:', message.callId);
          this.store.dispatch(updateCallParticipants([deviceId]));
          break;
          
        case 'CALL_END':
          // Handle call end notification
          console.log('Call ended:', message.callId);
          this.store.dispatch(updateCallParticipants([]));
          break;
          
        case 'VOICE_MESSAGE':
          // Handle incoming voice message
          console.log('Voice message received from:', deviceId);
          this.store.dispatch(addVoiceMessage({
            audioPath: message.audioPath,
            duration: message.duration,
            quality: message.quality,
            timestamp: message.timestamp,
            sender: deviceId,
            type: 'incoming',
            encrypted: message.encrypted || false
          }));
          break;
          
        case 'CALL_QUALITY_UPDATE':
          // Handle call quality updates for routing optimization
          console.log('Call quality update:', message.qualityMetrics);
          // Could be used to adjust routing algorithms
          break;
          
        case 'CALL_PARTICIPANT_JOIN':
          // Handle participant joining a call
          console.log('Participant joined call:', message.participantId);
          break;
          
        case 'CALL_PARTICIPANT_LEAVE':
          // Handle participant leaving a call
          console.log('Participant left call:', message.participantId);
          break;
          
        // ===========================
        // PHASE 2: EMERGENCY CALLING MESSAGES
        // ===========================
        
        case 'EMERGENCY_CALL':
          // Handle emergency call initiation
          console.log('Emergency call initiated:', message.callId, 'Priority:', message.priority);
          // Handle priority routing and emergency call setup
          break;
          
        case 'EMERGENCY_BROADCAST':
          // Handle emergency broadcast signal
          console.log('Emergency broadcast from:', deviceId, 'Type:', message.emergencyType);
          // Handle emergency broadcast reception and response
          break;
          
        case 'EMERGENCY_BROADCAST_START':
          // Handle start of emergency broadcast
          console.log('Emergency broadcast started:', message.broadcastId);
          // Notify UI and prepare for emergency audio reception
          break;
          
        case 'EMERGENCY_BROADCAST_END':
          // Handle end of emergency broadcast
          console.log('Emergency broadcast ended');
          // Clean up emergency broadcast resources
          break;
          
        case 'BROADCAST_START':
          // Handle start of regular voice broadcast
          console.log('Voice broadcast started with', message.listeners, 'listeners');
          // Prepare for broadcast audio reception
          break;
          
        case 'BROADCAST_END':
          // Handle end of regular voice broadcast
          console.log('Voice broadcast ended');
          // Process broadcast audio if received
          break;
          
        case 'EMERGENCY_CONTACTS_CALL':
          // Handle emergency contacts calling
          console.log('Emergency contacts call:', message.emergencyType, 'Contacts:', message.contactCount);
          // Handle priority routing for emergency contact calls
          break;
          
        case 'SOS_SIGNAL':
          // Handle SOS emergency signal
          console.log('SOS signal received from:', deviceId);
          // Trigger emergency response protocol
          // Notify emergency contacts if configured
          break;
          
        case 'EMERGENCY_RESPONSE':
          // Handle response to emergency signal
          console.log('Emergency response from:', deviceId, 'Type:', message.responseType);
          // Update emergency status and notify original sender
          break;
          
        case 'PRIORITY_ROUTING_REQUEST':
          // Handle priority routing request for emergency calls
          console.log('Priority routing request for call:', message.callId);
          // Implement emergency call prioritization
          break;
          
        case 'EMERGENCY_LOCATION_UPDATE':
          // Handle location updates during emergency
          console.log('Emergency location update:', message.location);
          // Update emergency contact with current location
          break;
          
        case 'MEDICAL_INFO_REQUEST':
          // Handle request for medical information during emergency
          console.log('Medical info requested by:', deviceId);
          // Send medical information to authorized emergency responders
          break;
          
        // ===========================
        // PHASE 3: ADVANCED FEATURES MESSAGES
        // ===========================
        
        case 'MULTI_HOP_ROUTE_REQUEST':
          // Handle multi-hop route discovery request
          console.log('Multi-hop route request from:', deviceId, 'to:', message.targetId);
          // Process route discovery and respond with path information
          break;
          
        case 'MULTI_HOP_ROUTE_RESPONSE':
          // Handle multi-hop route discovery response
          console.log('Multi-hop route response:', message.route);
          // Update routing tables and establish call path
          break;
          
        case 'MULTI_HOP_CALL_DATA':
          // Handle call data routing through intermediate nodes
          console.log('Multi-hop call data for call:', message.callId);
          // Route audio data through established path
          break;
          
        case 'GROUP_CALL_CREATE':
          // Handle group conference call creation
          console.log('Group call created:', message.groupId, 'by:', deviceId);
          // Notify participants and prepare for call
          break;
          
        case 'GROUP_CALL_JOIN':
          // Handle participant joining group call
          console.log('Participant joined group call:', message.participantId, 'group:', message.groupId);
          // Add participant to group call session
          break;
          
        case 'GROUP_CALL_LEAVE':
          // Handle participant leaving group call
          console.log('Participant left group call:', message.participantId, 'group:', message.groupId);
          // Remove participant from group call session
          break;
          
        case 'GROUP_CALL_MUTE':
          // Handle group call mute command
          console.log('Participant muted:', message.participantId, 'in group:', message.groupId);
          // Apply mute state to participant
          break;
          
        case 'GROUP_CALL_PARTICIPANT_UPDATE':
          // Handle group call participant state updates
          console.log('Group call participant update:', message.participantId, 'state:', message.state);
          // Update participant status and audio levels
          break;
          
        case 'ADAPTIVE_QUALITY_UPDATE':
          // Handle adaptive quality setting updates
          console.log('Adaptive quality updated to:', message.quality);
          // Update audio quality based on network conditions
          break;
          
        case 'NETWORK_QUALITY_REPORT':
          // Handle network quality reports from peers
          console.log('Network quality report from:', deviceId, 'quality:', message.quality);
          // Update network metrics for adaptive bitrate
          break;
          
        case 'CALL_RECORDING_START':
          // Handle call recording start notification
          console.log('Call recording started:', message.recordingId, 'call:', message.callId);
          // Notify participants that call is being recorded
          break;
          
        case 'CALL_RECORDING_STOP':
          // Handle call recording stop notification
          console.log('Call recording stopped:', message.recordingId);
          // Process recording completion and transcript generation
          break;
          
        case 'TRANSCRIPT_SEGMENT':
          // Handle individual transcript segments
          console.log('Transcript segment received:', message.segmentIndex);
          // Accumulate transcript segments for full transcript
          break;
          
        case 'TRANSCRIPT_COMPLETE':
          // Handle complete transcript availability
          console.log('Transcript complete for recording:', message.recordingId);
          // Make transcript available to participants
          break;
          
        case 'NETWORK_TOPOLOGY_UPDATE':
          // Handle network topology updates
          console.log('Network topology updated:', message.topology);
          // Update network visualization and routing tables
          break;
          
        case 'ROUTE_METRICS_UPDATE':
          // Handle route performance metrics
          console.log('Route metrics update:', message.metrics);
          // Update route optimization algorithms
          break;
          
        default:
          console.log('Unknown message type:', message.type);
      }
      
      // Store in mesh message history
      this.store.dispatch(addMeshMessage(message));
      
      // Update network stats
      this.store.dispatch(updateNetworkStats({
        messagesReceived: this.store.getState().mesh.networkStats.messagesReceived + 1,
      }));
      
    } catch (error) {
      console.error('Failed to handle incoming message:', error);
    }
  }

  startMessageProcessing() {
    this.messageProcessingInterval = setInterval(() => {
      this.processMessageQueue();
    }, 1000); // Process every second
  }

  processMessageQueue() {
    if (this.messageQueue.length === 0) return;
    
    const message = this.messageQueue.shift();
    
    // Store and forward logic
    if (message.recipients && message.recipients.length > 0) {
      // Send to specific recipients
      message.recipients.forEach(recipientId => {
        this.sendDirectMessage(message, recipientId);
      });
    } else {
      // Broadcast to all
      this.broadcastMessage(message);
    }
  }

  monitorNetworkState() {
    NetInfo.addEventListener(state => {
      console.log('Network state changed:', state);
      
      if (state.type === 'wifi' || state.type === 'cellular') {
        // Online - can use internet if needed
        this.store.dispatch(updateNetworkStats({
          hasInternet: true,
          connectionType: state.type,
        }));
      } else {
        // Offline - pure mesh networking
        this.store.dispatch(updateNetworkStats({
          hasInternet: false,
          connectionType: 'mesh',
        }));
      }
    });
  }

  stringToBytes(string) {
    const array = new Uint8Array(string.length);
    for (let i = 0; i < string.length; i++) {
      array[i] = string.charCodeAt(i);
    }
    return array;
  }

  getNetworkStats() {
    return {
      connectedDevices: this.connectedDevices.size,
      discoveredDevices: this.discoveredDevices.size,
      isScanning: this.isScanning,
      isInitialized: this.isInitialized,
      batteryLevel: this.getAverageBatteryLevel(),
      networkRange: this.calculateNetworkRange(),
    };
  }

  getAverageBatteryLevel() {
    if (this.connectedDevices.size === 0) return 100;
    
    const total = Array.from(this.connectedDevices.values())
      .reduce((sum, device) => sum + (device.batteryLevel || 0), 0);
    
    return Math.round(total / this.connectedDevices.size);
  }

  calculateNetworkRange() {
    // Calculate approximate network range based on device distances
    // This would use actual distance calculations in a real implementation
    return this.discoveredDevices.size * 100; // meters
  }

  cleanup() {
    console.log('Cleaning up Mesh Networking Service...');
    
    // Stop all intervals
    if (this.discoveryInterval) {
      clearInterval(this.discoveryInterval);
    }
    
    if (this.messageProcessingInterval) {
      clearInterval(this.messageProcessingInterval);
    }
    
    // Disconnect from all devices
    this.connectedDevices.forEach((device, deviceId) => {
      this.bleManager.cancelDeviceConnection(deviceId);
    });
    
    // Stop scanning
    this.bleManager.stopScan();
    
    // Clear data
    this.connectedDevices.clear();
    this.discoveredDevices.clear();
    this.messageQueue = [];
    
    this.isInitialized = false;
  }
}

export default MeshNetworkingService;
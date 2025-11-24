import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import VoiceCallService from '../../services/VoiceCallService';
import MeshNetworkingService from '../../services/MeshNetworkingService';

// Async thunks for voice call operations
export const initiateVoiceCall = createAsyncThunk(
  'voiceCall/initiateVoiceCall',
  async ({ targetUserId, callType }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.initiateCall(targetUserId, callType);
      
      if (result.success) {
        // Send call initiation over mesh network
        await MeshNetworkingService.sendMessage({
          type: 'CALL_INITIATE',
          callId: result.callId,
          targetUserId: targetUserId,
          callType: callType,
          timestamp: Date.now()
        });
        
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const answerVoiceCall = createAsyncThunk(
  'voiceCall/answerVoiceCall',
  async ({ callId }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.answerCall(callId);
      
      if (result.success) {
        // Send answer notification over mesh network
        await MeshNetworkingService.sendMessage({
          type: 'CALL_ANSWER',
          callId: callId,
          timestamp: Date.now()
        });
        
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const endVoiceCall = createAsyncThunk(
  'voiceCall/endVoiceCall',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { voiceCall } = getState();
      const result = await VoiceCallService.endCall();
      
      if (result.success && voiceCall.currentCall) {
        // Send call end notification over mesh network
        await MeshNetworkingService.sendMessage({
          type: 'CALL_END',
          callId: voiceCall.currentCall.id,
          duration: result.duration,
          timestamp: Date.now()
        });
        
        return result;
      } else {
        return rejectWithValue(result.error || 'No active call');
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const startVoiceMessage = createAsyncThunk(
  'voiceCall/startVoiceMessage',
  async ({ quality }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.startVoiceMessage(quality);
      
      if (result.success) {
        return {
          quality: quality,
          timestamp: Date.now()
        };
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const stopVoiceMessage = createAsyncThunk(
  'voiceCall/stopVoiceMessage',
  async (_, { getState, rejectWithValue }) => {
    try {
      const result = await VoiceCallService.stopVoiceMessage();
      
      if (result.success) {
        return {
          audioPath: result.audioPath,
          duration: result.duration,
          timestamp: Date.now()
        };
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const toggleSpeaker = createAsyncThunk(
  'voiceCall/toggleSpeaker',
  async (_, { getState, rejectWithValue }) => {
    try {
      const result = VoiceCallService.toggleSpeaker();
      
      if (result.success) {
        return {
          speakerEnabled: result.speakerEnabled,
          timestamp: Date.now()
        };
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const toggleMicrophone = createAsyncThunk(
  'voiceCall/toggleMicrophone',
  async (_, { getState, rejectWithValue }) => {
    try {
      const result = VoiceCallService.toggleMicrophone();
      
      if (result.success) {
        return {
          microphoneMuted: result.microphoneMuted,
          timestamp: Date.now()
        };
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const setAudioCodec = createAsyncThunk(
  'voiceCall/setAudioCodec',
  async ({ codec, bitrate, quality }, { rejectWithValue }) => {
    try {
      const result = VoiceCallService.setAudioCodec(codec, bitrate, quality);
      
      if (result.success) {
        return {
          codec: codec,
          bitrate: bitrate,
          quality: quality,
          settings: result.settings,
          timestamp: Date.now()
        };
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Phase 2: Emergency Calling Actions
export const activateSOS = createAsyncThunk(
  'voiceCall/activateSOS',
  async (_, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.activateSOS();
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deactivateSOS = createAsyncThunk(
  'voiceCall/deactivateSOS',
  async (_, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.deactivateSOS();
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const initiateEmergencyCall = createAsyncThunk(
  'voiceCall/initiateEmergencyCall',
  async ({ targetUserId, priority }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.initiateEmergencyCall(targetUserId, priority);
      
      if (result.success) {
        // Send emergency call over mesh network with priority
        await MeshNetworkingService.sendMessage({
          type: 'EMERGENCY_CALL',
          callId: result.callId,
          targetUserId,
          priority,
          timestamp: Date.now()
        });
        
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const startEmergencyBroadcast = createAsyncThunk(
  'voiceCall/startEmergencyBroadcast',
  async (_, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.startEmergencyBroadcast();
      
      if (result.success) {
        // Send broadcast initiation over mesh network
        await MeshNetworkingService.sendMessage({
          type: 'EMERGENCY_BROADCAST_START',
          broadcastId: result.broadcastId,
          timestamp: Date.now()
        });
        
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const stopEmergencyBroadcast = createAsyncThunk(
  'voiceCall/stopEmergencyBroadcast',
  async (_, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.stopEmergencyBroadcast();
      
      if (result.success) {
        // Send broadcast end over mesh network
        await MeshNetworkingService.sendMessage({
          type: 'EMERGENCY_BROADCAST_END',
          timestamp: Date.now()
        });
        
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const startBroadcast = createAsyncThunk(
  'voiceCall/startBroadcast',
  async ({ listeners }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.startBroadcast(listeners);
      
      if (result.success) {
        // Send broadcast over mesh network
        await MeshNetworkingService.sendMessage({
          type: 'BROADCAST_START',
          listeners: listeners.length,
          timestamp: Date.now()
        });
        
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const stopBroadcast = createAsyncThunk(
  'voiceCall/stopBroadcast',
  async (_, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.stopBroadcast();
      
      if (result.success) {
        // Send broadcast end over mesh network
        await MeshNetworkingService.sendMessage({
          type: 'BROADCAST_END',
          timestamp: Date.now()
        });
        
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const setEmergencyContacts = createAsyncThunk(
  'voiceCall/setEmergencyContacts',
  async ({ contacts }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.setEmergencyContacts(contacts);
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const callEmergencyContacts = createAsyncThunk(
  'voiceCall/callEmergencyContacts',
  async ({ emergencyType }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.callEmergencyContacts(emergencyType);
      
      if (result.success) {
        // Send emergency contact calls over mesh network
        await MeshNetworkingService.sendMessage({
          type: 'EMERGENCY_CONTACTS_CALL',
          emergencyType,
          contactCount: result.calls.length,
          timestamp: Date.now()
        });
        
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const enterEmergencyMode = createAsyncThunk(
  'voiceCall/enterEmergencyMode',
  async (_, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.enterEmergencyMode();
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const exitEmergencyMode = createAsyncThunk(
  'voiceCall/exitEmergencyMode',
  async (_, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.exitEmergencyMode();
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ===========================
// PHASE 3: ADVANCED FEATURES ASYNC THUNKS
// ===========================

// Initialize advanced features
export const initializeAdvancedFeatures = createAsyncThunk(
  'voiceCall/initializeAdvancedFeatures',
  async (_, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.initializeAdvancedFeatures();
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Multi-hop routing thunks
export const findOptimalRoute = createAsyncThunk(
  'voiceCall/findOptimalRoute',
  async ({ sourceId, targetId, maxHops }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.findOptimalRoute(sourceId, targetId, maxHops);
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const routeCallThroughHops = createAsyncThunk(
  'voiceCall/routeCallThroughHops',
  async ({ sourceId, targetId, callData }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.routeCallThroughHops(sourceId, targetId, callData);
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Group conference call thunks
export const createGroupCall = createAsyncThunk(
  'voiceCall/createGroupCall',
  async ({ creatorId, participantIds, callOptions }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.createGroupCall(creatorId, participantIds, callOptions);
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const joinGroupCall = createAsyncThunk(
  'voiceCall/joinGroupCall',
  async ({ groupId, userId, joinOptions }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.joinGroupCall(groupId, userId, joinOptions);
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const leaveGroupCall = createAsyncThunk(
  'voiceCall/leaveGroupCall',
  async ({ groupId, userId }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.leaveGroupCall(groupId, userId);
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const muteParticipant = createAsyncThunk(
  'voiceCall/muteParticipant',
  async ({ groupId, participantId, moderatorId, muted }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.muteParticipant(groupId, participantId, moderatorId, muted);
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Adaptive bitrate thunks
export const monitorNetworkConditions = createAsyncThunk(
  'voiceCall/monitorNetworkConditions',
  async (_, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.monitorNetworkConditions();
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const adaptAudioQuality = createAsyncThunk(
  'voiceCall/adaptAudioQuality',
  async (_, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.adaptAudioQuality();
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Call recording thunks
export const startCallRecording = createAsyncThunk(
  'voiceCall/startCallRecording',
  async ({ callId, recordingOptions }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.startCallRecording(callId, recordingOptions);
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const stopCallRecording = createAsyncThunk(
  'voiceCall/stopCallRecording',
  async ({ callId }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.stopCallRecording(callId);
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const generateTranscript = createAsyncThunk(
  'voiceCall/generateTranscript',
  async ({ recordingId }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.generateTranscript(recordingId);
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteRecording = createAsyncThunk(
  'voiceCall/deleteRecording',
  async ({ recordingId }, { rejectWithValue }) => {
    try {
      const result = await VoiceCallService.deleteRecording(recordingId);
      
      if (result.success) {
        return result;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Initial state
const initialState = {
  // Current call state
  currentCall: null,
  callHistory: [],
  isCallActive: false,
  isIncomingCall: false,
  incomingCall: null,
  
  // Voice messaging state
  isRecording: false,
  recordingQuality: 'medium',
  voiceMessages: [],
  
  // Call controls
  isSpeakerOn: false,
  microphoneMuted: false,
  callParticipants: [],
  
  // Audio settings
  audioCodec: 'aac',
  audioBitrate: 64000,
  audioQuality: 'medium',
  availableCodecs: {},
  
  // Quality monitoring
  audioLevel: 0,
  callQuality: 'good',
  qualityMetrics: {},
  
  // UI state
  callScreenVisible: false,
  voiceMessageScreenVisible: false,
  
  // Loading states
  isInitiatingCall: false,
  isAnsweringCall: false,
  isEndingCall: false,
  isRecordingMessage: false,
  
  // Error state
  error: null,
  
  // Statistics
  totalCalls: 0,
  totalCallTime: 0,
  totalVoiceMessages: 0,
  
  // Phase 2: Emergency calling state
  sosActive: false,
  emergencyMode: false,
  broadcastActive: false,
  emergencyBroadcastActive: false,
  activeEmergencyCall: null,
  priorityQueue: [],
  emergencyContacts: [],
  isActivatingSOS: false,
  isStartingEmergencyBroadcast: false,
  isStartingBroadcast: false,
  isCallingEmergencyContacts: false,
  broadcastListenersCount: 0,

  // Phase 3: Advanced features state
  // Multi-hop routing
  multiHopActive: false,
  activeRoutes: [],
  isFindingRoute: false,
  
  // Group conference calls
  groupCalls: [],
  activeGroupCalls: new Set(),
  isCreatingGroupCall: false,
  
  // Adaptive bitrate optimization
  adaptiveQuality: 'medium',
  networkMetrics: {
    bandwidth: 1000,
    latency: 50,
    packetLoss: 0,
    jitter: 10,
    connectionQuality: 'good'
  },
  
  // Call recording and transcripts
  recordingActive: false,
  activeRecordings: [],
  recordings: [],
  transcripts: [],
  isStartingRecording: false,
  audioSampleRate: 22050,
  
  // Advanced features initialization
  isInitializingAdvancedFeatures: false,
  advancedFeaturesEnabled: {
    multiHopRouting: false,
    groupConferenceCalls: false,
    adaptiveBitrateOptimization: false,
    callRecordingAndTranscripts: false
  }
};

// Voice call slice
const voiceCallSlice = createSlice({
  name: 'voiceCall',
  initialState,
  reducers: {
    // Call state management
    setIncomingCall: (state, action) => {
      state.incomingCall = action.payload;
      state.isIncomingCall = true;
    },
    
    clearIncomingCall: (state) => {
      state.incomingCall = null;
      state.isIncomingCall = false;
    },
    
    setCallScreenVisible: (state, action) => {
      state.callScreenVisible = action.payload;
    },
    
    setVoiceMessageScreenVisible: (state, action) => {
      state.voiceMessageScreenVisible = action.payload;
    },
    
    // Audio level updates
    updateAudioLevel: (state, action) => {
      state.audioLevel = action.payload.level;
    },
    
    // Call quality updates
    updateCallQuality: (state, action) => {
      state.callQuality = action.payload.quality;
      state.qualityMetrics = action.payload;
    },
    
    // Add voice message to history
    addVoiceMessage: (state, action) => {
      const message = {
        ...action.payload,
        id: Date.now(),
        timestamp: action.payload.timestamp || Date.now()
      };
      state.voiceMessages.unshift(message);
      state.totalVoiceMessages += 1;
    },
    
    // Remove voice message
    removeVoiceMessage: (state, action) => {
      const messageId = action.payload;
      const messageIndex = state.voiceMessages.findIndex(msg => msg.id === messageId);
      if (messageIndex !== -1) {
        state.voiceMessages.splice(messageIndex, 1);
      }
    },
    
    // Update available codecs
    setAvailableCodecs: (state, action) => {
      state.availableCodecs = action.payload;
    },
    
    // Update call participants
    updateCallParticipants: (state, action) => {
      state.callParticipants = action.payload;
    },
    
    // Clear all errors
    clearError: (state) => {
      state.error = null;
    },
    
    // Reset voice call state
    resetVoiceCallState: (state) => {
      return {
        ...initialState,
        callHistory: state.callHistory,
        availableCodecs: state.availableCodecs,
        totalCalls: state.totalCalls,
        totalCallTime: state.totalCallTime,
        totalVoiceMessages: state.totalVoiceMessages,
        emergencyContacts: state.emergencyContacts // Preserve emergency contacts
      };
    },
    
    // Emergency-specific reducers
    setEmergencyContactsData: (state, action) => {
      state.emergencyContacts = action.payload;
    },
    
    updateBroadcastListenersCount: (state, action) => {
      state.broadcastListenersCount = action.payload;
    },
    
    clearEmergencyCallQueue: (state) => {
      state.priorityQueue = [];
      state.activeEmergencyCall = null;
    },
    
    updateEmergencyStatus: (state, action) => {
      const { sosActive, emergencyMode, broadcastActive, emergencyBroadcastActive } = action.payload;
      if (sosActive !== undefined) state.sosActive = sosActive;
      if (emergencyMode !== undefined) state.emergencyMode = emergencyMode;
      if (broadcastActive !== undefined) state.broadcastActive = broadcastActive;
      if (emergencyBroadcastActive !== undefined) state.emergencyBroadcastActive = emergencyBroadcastActive;
    }
  },
  
  extraReducers: (builder) => {
    // Initiate voice call
    builder
      .addCase(initiateVoiceCall.pending, (state) => {
        state.isInitiatingCall = true;
        state.error = null;
      })
      .addCase(initiateVoiceCall.fulfilled, (state, action) => {
        state.isInitiatingCall = false;
        state.isCallActive = true;
        state.currentCall = action.payload.callData;
        state.callParticipants = [action.payload.callData.target];
        state.totalCalls += 1;
        
        // Add to call history
        state.callHistory.unshift({
          id: action.payload.callId,
          type: action.payload.callData.type,
          target: action.payload.callData.target,
          direction: 'outgoing',
          status: 'connecting',
          startTime: Date.now(),
          quality: action.payload.callData.quality
        });
      })
      .addCase(initiateVoiceCall.rejected, (state, action) => {
        state.isInitiatingCall = false;
        state.error = action.payload;
      });
    
    // Answer voice call
    builder
      .addCase(answerVoiceCall.pending, (state) => {
        state.isAnsweringCall = true;
        state.error = null;
      })
      .addCase(answerVoiceCall.fulfilled, (state, action) => {
        state.isAnsweringCall = false;
        state.isCallActive = true;
        state.isIncomingCall = false;
        state.currentCall = state.incomingCall;
        state.incomingCall = null;
        state.callParticipants = [state.currentCall.initiator];
        
        // Update call history
        const callIndex = state.callHistory.findIndex(
          call => call.id === action.payload.callId
        );
        if (callIndex !== -1) {
          state.callHistory[callIndex].status = 'active';
          state.callHistory[callIndex].startTime = Date.now();
        }
      })
      .addCase(answerVoiceCall.rejected, (state, action) => {
        state.isAnsweringCall = false;
        state.error = action.payload;
      });
    
    // End voice call
    builder
      .addCase(endVoiceCall.pending, (state) => {
        state.isEndingCall = true;
        state.error = null;
      })
      .addCase(endVoiceCall.fulfilled, (state, action) => {
        state.isEndingCall = false;
        state.isCallActive = false;
        state.currentCall = null;
        state.callParticipants = [];
        state.totalCallTime += action.payload.duration;
        
        // Update call history
        if (state.callHistory.length > 0) {
          const lastCall = state.callHistory[0];
          if (lastCall.status === 'active' || lastCall.status === 'connecting') {
            lastCall.status = 'ended';
            lastCall.endTime = Date.now();
            lastCall.duration = action.payload.duration;
          }
        }
      })
      .addCase(endVoiceCall.rejected, (state, action) => {
        state.isEndingCall = false;
        state.error = action.payload;
      });
    
    // Start voice message
    builder
      .addCase(startVoiceMessage.pending, (state) => {
        state.isRecordingMessage = true;
        state.error = null;
      })
      .addCase(startVoiceMessage.fulfilled, (state, action) => {
        state.isRecordingMessage = false;
        state.isRecording = true;
        state.recordingQuality = action.payload.quality;
      })
      .addCase(startVoiceMessage.rejected, (state, action) => {
        state.isRecordingMessage = false;
        state.error = action.payload;
      });
    
    // Stop voice message
    builder
      .addCase(stopVoiceMessage.fulfilled, (state, action) => {
        state.isRecording = false;
        // Message will be added via action payload from the component
      })
      .addCase(stopVoiceMessage.rejected, (state, action) => {
        state.error = action.payload;
      });
    
    // Toggle speaker
    builder
      .addCase(toggleSpeaker.fulfilled, (state, action) => {
        state.isSpeakerOn = action.payload.speakerEnabled;
      })
      .addCase(toggleSpeaker.rejected, (state, action) => {
        state.error = action.payload;
      });
    
    // Toggle microphone
    builder
      .addCase(toggleMicrophone.fulfilled, (state, action) => {
        state.microphoneMuted = action.payload.microphoneMuted;
      })
      .addCase(toggleMicrophone.rejected, (state, action) => {
        state.error = action.payload;
      });
    
    // Set audio codec
    builder
      .addCase(setAudioCodec.fulfilled, (state, action) => {
        state.audioCodec = action.payload.codec;
        state.audioBitrate = action.payload.bitrate;
        state.audioQuality = action.payload.quality;
      })
      .addCase(setAudioCodec.rejected, (state, action) => {
        state.error = action.payload;
      });
    
    // ===========================
    // PHASE 2: EMERGENCY CALLING REDUCERS
    // ===========================
    
    // Activate SOS
    builder
      .addCase(activateSOS.pending, (state) => {
        state.isActivatingSOS = true;
        state.error = null;
      })
      .addCase(activateSOS.fulfilled, (state, action) => {
        state.isActivatingSOS = false;
        state.sosActive = true;
        state.emergencyMode = true;
        state.isSpeakerOn = true;
        state.microphoneMuted = false;
      })
      .addCase(activateSOS.rejected, (state, action) => {
        state.isActivatingSOS = false;
        state.error = action.payload;
      });
    
    // Deactivate SOS
    builder
      .addCase(deactivateSOS.fulfilled, (state, action) => {
        state.sosActive = false;
        state.emergencyMode = false;
        state.emergencyBroadcastActive = false;
      })
      .addCase(deactivateSOS.rejected, (state, action) => {
        state.error = action.payload;
      });
    
    // Initiate emergency call
    builder
      .addCase(initiateEmergencyCall.pending, (state) => {
        state.isInitiatingCall = true;
        state.error = null;
      })
      .addCase(initiateEmergencyCall.fulfilled, (state, action) => {
        state.isInitiatingCall = false;
        state.isCallActive = true;
        state.emergencyMode = true;
        state.activeEmergencyCall = action.payload;
        state.priorityQueue.push(action.payload);
        
        // Add to call history
        state.callHistory.unshift({
          id: action.payload.callId,
          type: 'emergency',
          target: action.payload.targetUserId,
          direction: 'outgoing',
          status: 'connecting',
          startTime: Date.now(),
          priority: action.payload.priority,
          emergencyLevel: action.payload.emergencyLevel
        });
      })
      .addCase(initiateEmergencyCall.rejected, (state, action) => {
        state.isInitiatingCall = false;
        state.error = action.payload;
      });
    
    // Start emergency broadcast
    builder
      .addCase(startEmergencyBroadcast.pending, (state) => {
        state.isStartingEmergencyBroadcast = true;
        state.error = null;
      })
      .addCase(startEmergencyBroadcast.fulfilled, (state, action) => {
        state.isStartingEmergencyBroadcast = false;
        state.emergencyBroadcastActive = true;
        state.isRecording = true;
        state.recordingQuality = 'emergency';
      })
      .addCase(startEmergencyBroadcast.rejected, (state, action) => {
        state.isStartingEmergencyBroadcast = false;
        state.error = action.payload;
      });
    
    // Stop emergency broadcast
    builder
      .addCase(stopEmergencyBroadcast.fulfilled, (state, action) => {
        state.emergencyBroadcastActive = false;
        state.isRecording = false;
      })
      .addCase(stopEmergencyBroadcast.rejected, (state, action) => {
        state.error = action.payload;
      });
    
    // Start broadcast
    builder
      .addCase(startBroadcast.pending, (state) => {
        state.isStartingBroadcast = true;
        state.error = null;
      })
      .addCase(startBroadcast.fulfilled, (state, action) => {
        state.isStartingBroadcast = false;
        state.broadcastActive = true;
        state.isRecording = true;
        state.recordingQuality = 'emergency';
      })
      .addCase(startBroadcast.rejected, (state, action) => {
        state.isStartingBroadcast = false;
        state.error = action.payload;
      });
    
    // Stop broadcast
    builder
      .addCase(stopBroadcast.fulfilled, (state, action) => {
        state.broadcastActive = false;
        state.isRecording = false;
        state.broadcastListenersCount = 0;
      })
      .addCase(stopBroadcast.rejected, (state, action) => {
        state.error = action.payload;
      });
    
    // Set emergency contacts
    builder
      .addCase(setEmergencyContacts.fulfilled, (state, action) => {
        state.emergencyContacts = action.payload.contacts;
      })
      .addCase(setEmergencyContacts.rejected, (state, action) => {
        state.error = action.payload;
      });
    
    // Call emergency contacts
    builder
      .addCase(callEmergencyContacts.pending, (state) => {
        state.isCallingEmergencyContacts = true;
        state.error = null;
      })
      .addCase(callEmergencyContacts.fulfilled, (state, action) => {
        state.isCallingEmergencyContacts = false;
        state.emergencyMode = true;
        
        // Add calls to call history
        action.payload.calls.forEach((call, index) => {
          state.callHistory.unshift({
            id: `emergency_contact_${Date.now()}_${index}`,
            type: 'emergency_contact',
            target: call.contact,
            direction: 'outgoing',
            status: 'connecting',
            startTime: Date.now(),
            emergencyType: action.payload.emergencyType,
            priority: 'CRITICAL'
          });
        });
      })
      .addCase(callEmergencyContacts.rejected, (state, action) => {
        state.isCallingEmergencyContacts = false;
        state.error = action.payload;
      });
    
    // Enter emergency mode
    builder
      .addCase(enterEmergencyMode.fulfilled, (state, action) => {
        state.emergencyMode = true;
        state.isSpeakerOn = true;
        state.microphoneMuted = false;
        state.audioQuality = 'emergency';
        state.audioBitrate = 16000;
        state.audioCodec = 'amr';
      })
      .addCase(enterEmergencyMode.rejected, (state, action) => {
        state.error = action.payload;
      });
    
    // Exit emergency mode
    builder
      .addCase(exitEmergencyMode.fulfilled, (state, action) => {
        state.emergencyMode = false;
        state.audioQuality = action.payload.settings.quality;
        state.audioBitrate = action.payload.settings.bitrate;
        state.audioCodec = action.payload.settings.codec;
      })
      .addCase(exitEmergencyMode.rejected, (state, action) => {
        state.error = action.payload;
      });

    // ===========================
    // PHASE 3: ADVANCED FEATURES
    // ===========================

    // Initialize advanced features
    builder
      .addCase(initializeAdvancedFeatures.pending, (state) => {
        state.isInitializingAdvancedFeatures = true;
        state.error = null;
      })
      .addCase(initializeAdvancedFeatures.fulfilled, (state, action) => {
        state.isInitializingAdvancedFeatures = false;
        state.advancedFeaturesEnabled = action.payload.features;
      })
      .addCase(initializeAdvancedFeatures.rejected, (state, action) => {
        state.isInitializingAdvancedFeatures = false;
        state.error = action.payload;
      });

    // Multi-hop routing thunks
    builder
      .addCase(findOptimalRoute.pending, (state) => {
        state.isFindingRoute = true;
        state.error = null;
      })
      .addCase(findOptimalRoute.fulfilled, (state, action) => {
        state.isFindingRoute = false;
        if (action.payload.success) {
          state.activeRoutes = state.activeRoutes || [];
          state.activeRoutes.push(action.payload.route);
        }
      })
      .addCase(findOptimalRoute.rejected, (state, action) => {
        state.isFindingRoute = false;
        state.error = action.payload;
      });

    builder
      .addCase(routeCallThroughHops.fulfilled, (state, action) => {
        if (action.payload.success) {
          state.multiHopActive = true;
          state.activeRoutes = state.activeRoutes || [];
          state.activeRoutes.push(action.payload.route);
        }
      })
      .addCase(routeCallThroughHops.rejected, (state, action) => {
        state.error = action.payload;
      });

    // Group conference call thunks
    builder
      .addCase(createGroupCall.pending, (state) => {
        state.isCreatingGroupCall = true;
        state.error = null;
      })
      .addCase(createGroupCall.fulfilled, (state, action) => {
        state.isCreatingGroupCall = false;
        if (action.payload.success) {
          const groupCall = action.payload.groupCall;
          state.groupCalls = state.groupCalls || [];
          state.groupCalls.push(groupCall);
          state.activeGroupCalls = state.activeGroupCalls || new Set();
          state.activeGroupCalls.add(groupCall.groupId);
        }
      })
      .addCase(createGroupCall.rejected, (state, action) => {
        state.isCreatingGroupCall = false;
        state.error = action.payload;
      });

    builder
      .addCase(joinGroupCall.fulfilled, (state, action) => {
        if (action.payload.success) {
          const groupCall = action.payload.groupCall;
          state.activeGroupCalls = state.activeGroupCalls || new Set();
          state.activeGroupCalls.add(groupCall.groupId);
          
          // Update group call in array
          const index = state.groupCalls.findIndex(gc => gc.groupId === groupCall.groupId);
          if (index !== -1) {
            state.groupCalls[index] = groupCall;
          }
        }
      })
      .addCase(joinGroupCall.rejected, (state, action) => {
        state.error = action.payload;
      });

    builder
      .addCase(leaveGroupCall.fulfilled, (state, action) => {
        state.activeGroupCalls.delete(action.meta.arg.groupId);
      })
      .addCase(leaveGroupCall.rejected, (state, action) => {
        state.error = action.payload;
      });

    builder
      .addCase(muteParticipant.fulfilled, (state, action) => {
        if (action.payload.success) {
          const { groupId, participantId, muted } = action.meta.arg;
          const groupCall = state.groupCalls.find(gc => gc.groupId === groupId);
          if (groupCall && groupCall.audioStreams) {
            const stream = groupCall.audioStreams.find(s => s.participantId === participantId);
            if (stream) {
              stream.muted = muted;
            }
          }
        }
      })
      .addCase(muteParticipant.rejected, (state, action) => {
        state.error = action.payload;
      });

    // Adaptive bitrate thunks
    builder
      .addCase(monitorNetworkConditions.fulfilled, (state, action) => {
        if (action.payload.success) {
          state.networkMetrics = action.payload.metrics;
        }
      })
      .addCase(monitorNetworkConditions.rejected, (state, action) => {
        state.error = action.payload;
      });

    builder
      .addCase(adaptAudioQuality.fulfilled, (state, action) => {
        if (action.payload.success) {
          state.adaptiveQuality = action.payload.quality;
          state.audioQuality = action.payload.quality;
          
          if (action.payload.settings) {
            state.audioBitrate = action.payload.settings.bitrate;
            state.audioSampleRate = action.payload.settings.sampleRate;
          }
        }
      })
      .addCase(adaptAudioQuality.rejected, (state, action) => {
        state.error = action.payload;
      });

    // Call recording thunks
    builder
      .addCase(startCallRecording.pending, (state) => {
        state.isStartingRecording = true;
        state.error = null;
      })
      .addCase(startCallRecording.fulfilled, (state, action) => {
        state.isStartingRecording = false;
        if (action.payload.success) {
          const { recording } = action.payload;
          state.activeRecordings = state.activeRecordings || [];
          state.activeRecordings.push(recording);
          state.recordingActive = true;
        }
      })
      .addCase(startCallRecording.rejected, (state, action) => {
        state.isStartingRecording = false;
        state.error = action.payload;
      });

    builder
      .addCase(stopCallRecording.fulfilled, (state, action) => {
        if (action.payload.success) {
          const { recording } = action.payload;
          state.recordings = state.recordings || [];
          state.recordings.push(recording);
          
          // Remove from active recordings
          state.activeRecordings = state.activeRecordings.filter(
            r => r.callId !== action.meta.arg.callId
          );
          
          if (state.activeRecordings.length === 0) {
            state.recordingActive = false;
          }
        }
      })
      .addCase(stopCallRecording.rejected, (state, action) => {
        state.error = action.payload;
      });

    builder
      .addCase(generateTranscript.fulfilled, (state, action) => {
        if (action.payload.success) {
          const { transcript } = action.payload;
          state.transcripts = state.transcripts || [];
          state.transcripts.push(transcript);
        }
      })
      .addCase(generateTranscript.rejected, (state, action) => {
        state.error = action.payload;
      });

    builder
      .addCase(deleteRecording.fulfilled, (state, action) => {
        const recordingId = action.meta.arg.recordingId;
        state.recordings = state.recordings.filter(r => r.recordingId !== recordingId);
        state.transcripts = state.transcripts.filter(t => t.recordingId !== recordingId);
      })
      .addCase(deleteRecording.rejected, (state, action) => {
        state.error = action.payload;
      });
  }
});

// Export actions
export const {
  setIncomingCall,
  clearIncomingCall,
  setCallScreenVisible,
  setVoiceMessageScreenVisible,
  updateAudioLevel,
  updateCallQuality,
  addVoiceMessage,
  removeVoiceMessage,
  setAvailableCodecs,
  updateCallParticipants,
  clearError,
  resetVoiceCallState,
  setEmergencyContactsData,
  updateBroadcastListenersCount,
  clearEmergencyCallQueue,
  updateEmergencyStatus
} = voiceCallSlice.actions;

// Selectors
export const selectCurrentCall = (state) => state.voiceCall.currentCall;
export const selectIsCallActive = (state) => state.voiceCall.isCallActive;
export const selectIsIncomingCall = (state) => state.voiceCall.isIncomingCall;
export const selectIncomingCall = (state) => state.voiceCall.incomingCall;
export const selectIsRecording = (state) => state.voiceCall.isRecording;
export const selectRecordingQuality = (state) => state.voiceCall.recordingQuality;
export const selectVoiceMessages = (state) => state.voiceCall.voiceMessages;
export const selectIsSpeakerOn = (state) => state.voiceCall.isSpeakerOn;
export const selectMicrophoneMuted = (state) => state.voiceCall.microphoneMuted;
export const selectCallParticipants = (state) => state.voiceCall.callParticipants;
export const selectAudioLevel = (state) => state.voiceCall.audioLevel;
export const selectCallQuality = (state) => state.voiceCall.callQuality;
export const selectCallScreenVisible = (state) => state.voiceCall.callScreenVisible;
export const selectVoiceMessageScreenVisible = (state) => state.voiceCall.voiceMessageScreenVisible;
export const selectIsInitiatingCall = (state) => state.voiceCall.isInitiatingCall;
export const selectIsAnsweringCall = (state) => state.voiceCall.isAnsweringCall;
export const selectIsEndingCall = (state) => state.voiceCall.isEndingCall;
export const selectIsRecordingMessage = (state) => state.voiceCall.isRecordingMessage;
export const selectVoiceCallError = (state) => state.voiceCall.error;
export const selectCallHistory = (state) => state.voiceCall.callHistory;
export const selectAvailableCodecs = (state) => state.voiceCall.availableCodecs;
export const selectVoiceCallStats = (state) => ({
  totalCalls: state.voiceCall.totalCalls,
  totalCallTime: state.voiceCall.totalCallTime,
  totalVoiceMessages: state.voiceCall.totalVoiceMessages
});

// Phase 2: Emergency calling selectors
export const selectSOSActive = (state) => state.voiceCall.sosActive;
export const selectEmergencyMode = (state) => state.voiceCall.emergencyMode;
export const selectBroadcastActive = (state) => state.voiceCall.broadcastActive;
export const selectEmergencyBroadcastActive = (state) => state.voiceCall.emergencyBroadcastActive;
export const selectActiveEmergencyCall = (state) => state.voiceCall.activeEmergencyCall;
export const selectPriorityQueue = (state) => state.voiceCall.priorityQueue;
export const selectEmergencyContacts = (state) => state.voiceCall.emergencyContacts;
export const selectIsActivatingSOS = (state) => state.voiceCall.isActivatingSOS;
export const selectIsStartingEmergencyBroadcast = (state) => state.voiceCall.isStartingEmergencyBroadcast;
export const selectIsStartingBroadcast = (state) => state.voiceCall.isStartingBroadcast;
export const selectIsCallingEmergencyContacts = (state) => state.voiceCall.isCallingEmergencyContacts;
export const selectBroadcastListenersCount = (state) => state.voiceCall.broadcastListenersCount;
export const selectEmergencyStatus = (state) => ({
  sosActive: state.voiceCall.sosActive,
  emergencyMode: state.voiceCall.emergencyMode,
  broadcastActive: state.voiceCall.broadcastActive,
  emergencyBroadcastActive: state.voiceCall.emergencyBroadcastActive
});

// Phase 3: Advanced features selectors
// Multi-hop routing selectors
export const selectMultiHopActive = (state) => state.voiceCall.multiHopActive;
export const selectActiveRoutes = (state) => state.voiceCall.activeRoutes;
export const selectIsFindingRoute = (state) => state.voiceCall.isFindingRoute;

// Group conference call selectors
export const selectGroupCalls = (state) => state.voiceCall.groupCalls;
export const selectActiveGroupCalls = (state) => state.voiceCall.activeGroupCalls;
export const selectIsCreatingGroupCall = (state) => state.voiceCall.isCreatingGroupCall;
export const selectGroupCallCount = (state) => state.voiceCall.groupCalls.length;
export const selectActiveGroupCallCount = (state) => state.voiceCall.activeGroupCalls.size;

// Adaptive bitrate optimization selectors
export const selectAdaptiveQuality = (state) => state.voiceCall.adaptiveQuality;
export const selectNetworkMetrics = (state) => state.voiceCall.networkMetrics;
export const selectConnectionQuality = (state) => state.voiceCall.networkMetrics.connectionQuality;

// Call recording and transcript selectors
export const selectRecordingActive = (state) => state.voiceCall.recordingActive;
export const selectActiveRecordings = (state) => state.voiceCall.activeRecordings;
export const selectRecordings = (state) => state.voiceCall.recordings;
export const selectTranscripts = (state) => state.voiceCall.transcripts;
export const selectIsStartingRecording = (state) => state.voiceCall.isStartingRecording;
export const selectRecordingCount = (state) => state.voiceCall.recordings.length;
export const selectTranscriptCount = (state) => state.voiceCall.transcripts.length;

// Advanced features initialization selectors
export const selectIsInitializingAdvancedFeatures = (state) => state.voiceCall.isInitializingAdvancedFeatures;
export const selectAdvancedFeaturesEnabled = (state) => state.voiceCall.advancedFeaturesEnabled;

// Combined advanced features status
export const selectAdvancedFeaturesStatus = (state) => ({
  multiHopRouting: {
    active: state.voiceCall.multiHopActive,
    routes: state.voiceCall.activeRoutes.length
  },
  groupCalls: {
    active: state.voiceCall.activeGroupCalls.size,
    total: state.voiceCall.groupCalls.length
  },
  adaptiveBitrate: {
    quality: state.voiceCall.adaptiveQuality,
    networkMetrics: state.voiceCall.networkMetrics
  },
  recording: {
    active: state.voiceCall.recordingActive,
    recordings: state.voiceCall.recordings.length,
    transcripts: state.voiceCall.transcripts.length
  },
  initialized: state.voiceCall.advancedFeaturesEnabled
});

// Export reducer
export default voiceCallSlice.reducer;
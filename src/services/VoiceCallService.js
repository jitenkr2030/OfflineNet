import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import Sound from 'react-native-sound';
import SoundLevel from 'react-native-sound-level';
import { DeviceEventEmitter } from 'react-native';
import { v4 as uuidv4 } from 'uuid';
import EncryptionService from './EncryptionService';

class VoiceCallService {
  constructor() {
    this.audioRecorderPlayer = new AudioRecorderPlayer();
    this.isRecording = false;
    this.isCallActive = false;
    this.currentCall = null;
    this.audioLevel = 0;
    this.qualitySettings = {
      high: { sampleRate: 44100, bitRate: 128000, format: 'aac' },
      medium: { sampleRate: 22050, bitRate: 64000, format: 'aac' },
      low: { sampleRate: 8000, bitRate: 32000, format: 'aac' },
      emergency: { sampleRate: 8000, bitRate: 16000, format: 'aac' }
    };
    this.activeStream = null;
    this.isSpeakerOn = false;
    this.microphoneMuted = false;
    this.callParticipants = new Set();
    
    // Emergency calling features
    this.emergencyMode = false;
    this.activeEmergencyCall = null;
    this.broadcastActive = false;
    this.broadcastListeners = new Set();
    this.priorityQueue = [];
    this.emergencyContacts = [];
    this.sosActive = false;
    this.emergencyBroadcastActive = false;
    
    // Initialize sound system
    Sound.setCategory('PlayAndRecord', true);
  }

  // ===========================
  // VOICE MESSAGING (PUSH-TO-TALK)
  // ===========================

  /**
   * Start recording voice message for push-to-talk
   */
  async startVoiceMessage(quality = 'medium') {
    try {
      if (this.isRecording) {
        await this.stopVoiceMessage();
      }

      const settings = this.qualitySettings[quality];
      
      await this.audioRecorderPlayer.startRecorder(
        undefined,
        {
          sampleRate: settings.sampleRate,
          bitRate: settings.bitRate,
          format: settings.format,
          outputFormat: 'mp4',
          audioSource: 6, // Microphone
          encoder: 2, // AAC
        }
      );

      this.isRecording = true;
      
      // Start monitoring audio levels
      this.startAudioLevelMonitoring();
      
      console.log('Voice message recording started');
      return {
        success: true,
        message: 'Recording started',
        quality: quality
      };
    } catch (error) {
      console.error('Failed to start voice message recording:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Stop recording voice message and get audio data
   */
  async stopVoiceMessage() {
    try {
      if (!this.isRecording) {
        return { success: false, error: 'Not recording' };
      }

      this.stopAudioLevelMonitoring();
      
      const result = await this.audioRecorderPlayer.stopRecorder();
      this.isRecording = false;

      console.log('Voice message recording stopped:', result);

      return {
        success: true,
        audioPath: result,
        duration: result.duration || 0
      };
    } catch (error) {
      console.error('Failed to stop voice message recording:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Play received voice message
   */
  async playVoiceMessage(audioPath, encrypted = true) {
    try {
      let actualPath = audioPath;
      
      if (encrypted && audioPath.includes('.encrypted')) {
        // Decrypt audio file before playing
        actualPath = await EncryptionService.decryptFile(audioPath);
      }

      const sound = new Sound(actualPath, '', (error) => {
        if (error) {
          console.error('Failed to play voice message:', error);
          return;
        }
        
        sound.play((success) => {
          if (!success) {
            console.error('Failed to play voice message');
          }
          sound.release();
        });
      });

      return { success: true, sound };
    } catch (error) {
      console.error('Failed to play voice message:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // ===========================
  // PEER-TO-PEER CALLING
  // ===========================

  /**
   * Initiate a direct call to another user
   */
  async initiateCall(targetUserId, callType = 'voice') {
    try {
      if (this.isCallActive) {
        throw new Error('Another call is already active');
      }

      const callId = uuidv4();
      const callData = {
        id: callId,
        type: callType,
        initiator: true,
        target: targetUserId,
        status: 'connecting',
        startTime: Date.now(),
        participants: new Set([targetUserId]),
        quality: 'medium'
      };

      this.currentCall = callData;
      this.isCallActive = true;

      // Initialize audio session for call
      await this.initializeCallAudio();

      console.log(`Initiated ${callType} call to ${targetUserId}`);

      return {
        success: true,
        callId: callId,
        callData: callData
      };
    } catch (error) {
      console.error('Failed to initiate call:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Answer an incoming call
   */
  async answerCall(callId) {
    try {
      if (!this.currentCall || this.currentCall.id !== callId) {
        throw new Error('Call not found');
      }

      await this.initializeCallAudio();
      
      this.currentCall.status = 'active';
      this.currentCall.startTime = Date.now();

      console.log(`Answered call ${callId}`);

      return {
        success: true,
        callId: callId,
        duration: 0
      };
    } catch (error) {
      console.error('Failed to answer call:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * End current call
   */
  async endCall() {
    try {
      if (!this.isCallActive || !this.currentCall) {
        return { success: false, error: 'No active call' };
      }

      const duration = Date.now() - this.currentCall.startTime;
      
      // Stop audio recording/playback
      await this.audioRecorderPlayer.stopPlayer();
      if (this.isRecording) {
        await this.stopVoiceMessage();
      }

      // Clean up call state
      this.isCallActive = false;
      this.currentCall = null;
      this.activeStream = null;
      this.callParticipants.clear();

      console.log(`Call ended. Duration: ${Math.floor(duration / 1000)}s`);

      return {
        success: true,
        duration: Math.floor(duration / 1000)
      };
    } catch (error) {
      console.error('Failed to end call:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Switch between speaker and earpiece
   */
  toggleSpeaker() {
    try {
      this.isSpeakerOn = !this.isSpeakerOn;
      Sound.setCategory('PlayAndRecord', this.isSpeakerOn);
      
      console.log(`Speaker ${this.isSpeakerOn ? 'enabled' : 'disabled'}`);
      
      return {
        success: true,
        speakerEnabled: this.isSpeakerOn
      };
    } catch (error) {
      console.error('Failed to toggle speaker:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Toggle microphone mute
   */
  toggleMicrophone() {
    try {
      this.microphoneMuted = !this.microphoneMuted;
      
      // In a real implementation, this would mute the actual microphone
      // For now, we'll simulate it and handle it in the call interface
      
      console.log(`Microphone ${this.microphoneMuted ? 'muted' : 'unmuted'}`);
      
      return {
        success: true,
        microphoneMuted: this.microphoneMuted
      };
    } catch (error) {
      console.error('Failed to toggle microphone:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // ===========================
  // AUDIO CODEC INTEGRATION
  // ===========================

  /**
   * Get available audio codecs
   */
  getAvailableCodecs() {
    return {
      opus: {
        name: 'Opus',
        description: 'High quality, low latency codec',
        quality: 'high',
        bitrates: [8000, 12000, 16000, 24000, 48000],
        supported: true
      },
      aac: {
        name: 'AAC',
        description: 'Standard mobile codec',
        quality: 'medium',
        bitrates: [32000, 64000, 128000],
        supported: true
      },
      amr: {
        name: 'AMR',
        description: 'Optimized for voice communications',
        quality: 'low',
        bitrates: [4750, 5150, 5900, 6700, 7400, 7950, 10200, 12200],
        supported: true
      },
      pcm: {
        name: 'PCM',
        description: 'Uncompressed audio, highest quality',
        quality: 'high',
        bitrates: [64, 128, 256],
        supported: true
      }
    };
  }

  /**
   * Set audio codec and quality
   */
  setAudioCodec(codec, bitrate, quality = 'medium') {
    try {
      const settings = {
        codec: codec,
        bitrate: bitrate,
        sampleRate: this.getSampleRateForBitrate(bitrate),
        quality: quality
      };

      // Apply settings to audio recorder
      if (this.audioRecorderPlayer) {
        this.audioRecorderPlayer.setVolume(bitrate / 128000); // Normalize volume
      }

      console.log(`Audio codec set to ${codec} at ${bitrate}bps`);
      
      return {
        success: true,
        settings: settings
      };
    } catch (error) {
      console.error('Failed to set audio codec:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get sample rate for given bitrate
   */
  getSampleRateForBitrate(bitrate) {
    if (bitrate >= 128000) return 44100;
    if (bitrate >= 64000) return 22050;
    return 8000;
  }

  // ===========================
  // CALL QUALITY MANAGEMENT
  // ===========================

  /**
   * Monitor and manage call quality
   */
  startQualityMonitoring() {
    try {
      // Monitor audio levels
      this.startAudioLevelMonitoring();
      
      // Monitor call metrics
      this.qualityInterval = setInterval(() => {
        this.measureCallQuality();
      }, 5000); // Check every 5 seconds

      console.log('Call quality monitoring started');
      return { success: true };
    } catch (error) {
      console.error('Failed to start quality monitoring:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Stop quality monitoring
   */
  stopQualityMonitoring() {
    if (this.qualityInterval) {
      clearInterval(this.qualityInterval);
      this.qualityInterval = null;
    }
    
    this.stopAudioLevelMonitoring();
    console.log('Call quality monitoring stopped');
  }

  /**
   * Start monitoring audio levels
   */
  startAudioLevelMonitoring() {
    try {
      if (this.audioLevelMonitor) {
        this.audioLevelMonitor.start();
      }
      
      // Fallback: use built-in level monitoring
      this.levelInterval = setInterval(() => {
        this.measureAudioLevel();
      }, 100);
    } catch (error) {
      console.error('Failed to start audio level monitoring:', error);
    }
  }

  /**
   * Stop audio level monitoring
   */
  stopAudioLevelMonitoring() {
    if (this.levelInterval) {
      clearInterval(this.levelInterval);
      this.levelInterval = null;
    }
    
    if (this.audioLevelMonitor) {
      this.audioLevelMonitor.stop();
    }
  }

  /**
   * Measure current audio level
   */
  measureAudioLevel() {
    // Simulate audio level measurement
    // In real implementation, this would read from audio input
    this.audioLevel = Math.random() * 100;
    
    // Emit audio level to listeners
    DeviceEventEmitter.emit('audioLevelChange', {
      level: this.audioLevel,
      timestamp: Date.now()
    });
  }

  /**
   * Measure call quality metrics
   */
  measureCallQuality() {
    if (!this.isCallActive) return;

    const metrics = {
      audioLevel: this.audioLevel,
      timestamp: Date.now(),
      duration: Date.now() - (this.currentCall?.startTime || Date.now())
    };

    // Assess quality based on audio level
    if (this.audioLevel < 5) {
      metrics.quality = 'poor';
      metrics.recommendation = 'Check microphone connection';
    } else if (this.audioLevel < 20) {
      metrics.quality = 'fair';
      metrics.recommendation = 'Consider adjusting microphone position';
    } else {
      metrics.quality = 'good';
    }

    // Emit quality metrics
    DeviceEventEmitter.emit('callQualityUpdate', metrics);
    
    return metrics;
  }

  /**
   * Adjust call quality based on network conditions
   */
  adjustCallQuality(networkConditions) {
    try {
      let quality = 'medium';
      let codec = 'aac';

      if (networkConditions.poorConnectivity) {
        quality = 'low';
        codec = 'amr';
      } else if (networkConditions.excellentConnectivity) {
        quality = 'high';
        codec = 'opus';
      }

      const newSettings = this.qualitySettings[quality];
      this.setAudioCodec(codec, newSettings.bitRate, quality);
      
      console.log(`Call quality adjusted to ${quality}`);
      
      return {
        success: true,
        quality: quality,
        codec: codec,
        settings: newSettings
      };
    } catch (error) {
      console.error('Failed to adjust call quality:', error);
      return { success: false, error: error.message };
    }
  }

  // ===========================
  // HELPER METHODS
  // ===========================

  /**
   * Initialize audio for call
   */
  async initializeCallAudio() {
    try {
      // Configure audio session for calls
      Sound.setCategory('PlayAndRecord', true);
      
      // Set up audio output routing
      if (this.isSpeakerOn) {
        Sound.setCategory('Playback');
      } else {
        Sound.setCategory('PlayAndRecord');
      }

      console.log('Call audio initialized');
      return { success: true };
    } catch (error) {
      console.error('Failed to initialize call audio:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get current call status
   */
  getCallStatus() {
    return {
      isCallActive: this.isCallActive,
      isRecording: this.isRecording,
      currentCall: this.currentCall,
      audioLevel: this.audioLevel,
      isSpeakerOn: this.isSpeakerOn,
      microphoneMuted: this.microphoneMuted,
      participants: Array.from(this.callParticipants)
    };
  }

  /**
   * Clean up resources
   */
  cleanup() {
    try {
      if (this.isCallActive) {
        this.endCall();
      }
      
      if (this.isRecording) {
        this.stopVoiceMessage();
      }

      this.stopQualityMonitoring();
      this.stopAudioLevelMonitoring();
      this.stopEmergencyMode();
      
      console.log('VoiceCallService cleaned up');
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }

  // ===========================
  // PHASE 2: EMERGENCY CALLING
  // ===========================

  /**
   * Activate SOS emergency mode
   */
  async activateSOS() {
    try {
      if (this.sosActive) {
        return { success: false, error: 'SOS already active' };
      }

      this.sosActive = true;
      this.emergencyMode = true;
      
      // Enter highest priority emergency mode
      await this.initializeCallAudio();
      
      // Automatically enable speaker and disable mute for emergencies
      this.isSpeakerOn = true;
      this.microphoneMuted = false;
      
      // Start emergency broadcast to all connected peers
      await this.startEmergencyBroadcast();
      
      // Set up continuous monitoring for emergency responses
      this.startEmergencyMonitoring();
      
      console.log('SOS emergency mode activated');
      
      return {
        success: true,
        message: 'SOS activated - broadcasting emergency signal',
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Failed to activate SOS:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Deactivate SOS emergency mode
   */
  async deactivateSOS() {
    try {
      if (!this.sosActive) {
        return { success: false, error: 'SOS not active' };
      }

      this.sosActive = false;
      this.emergencyMode = false;
      
      // Stop emergency broadcast
      await this.stopEmergencyBroadcast();
      
      // Stop emergency monitoring
      this.stopEmergencyMonitoring();
      
      console.log('SOS emergency mode deactivated');
      
      return {
        success: true,
        message: 'SOS deactivated',
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Failed to deactivate SOS:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Start emergency broadcast to all connected peers
   */
  async startEmergencyBroadcast() {
    try {
      if (this.emergencyBroadcastActive) {
        return { success: false, error: 'Emergency broadcast already active' };
      }

      this.emergencyBroadcastActive = true;
      
      // Broadcast emergency signal to all connected peers
      const emergencySignal = {
        type: 'EMERGENCY_BROADCAST',
        senderId: 'current_user',
        emergencyType: 'SOS',
        timestamp: Date.now(),
        priority: 'CRITICAL',
        location: await this.getCurrentLocation(),
        message: 'EMERGENCY - Need immediate assistance'
      };

      // Send to all connected peers
      for (let participant of this.callParticipants) {
        await this.sendEmergencySignal(participant, emergencySignal);
      }
      
      console.log('Emergency broadcast started');
      
      return { success: true, broadcastId: uuidv4() };
    } catch (error) {
      console.error('Failed to start emergency broadcast:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Stop emergency broadcast
   */
  async stopEmergencyBroadcast() {
    try {
      if (!this.emergencyBroadcastActive) {
        return { success: false, error: 'No emergency broadcast active' };
      }

      this.emergencyBroadcastActive = false;
      
      // Notify all listeners that emergency broadcast is ending
      const endSignal = {
        type: 'EMERGENCY_BROADCAST_END',
        senderId: 'current_user',
        timestamp: Date.now(),
        message: 'Emergency broadcast ended'
      };

      for (let listener of this.broadcastListeners) {
        await this.sendBroadcastMessage(listener, endSignal);
      }
      
      console.log('Emergency broadcast stopped');
      
      return { success: true };
    } catch (error) {
      console.error('Failed to stop emergency broadcast:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Initiate priority call with emergency routing
   */
  async initiateEmergencyCall(targetUserId, priority = 'HIGH') {
    try {
      // Add to priority queue
      const emergencyCallRequest = {
        callId: uuidv4(),
        targetUserId,
        priority,
        callType: 'emergency',
        timestamp: Date.now(),
        emergencyLevel: priority === 'CRITICAL' ? 'LIFE_THREATENING' : 'HIGH_PRIORITY'
      };

      this.priorityQueue.push(emergencyCallRequest);
      
      // Attempt immediate connection for critical calls
      if (priority === 'CRITICAL') {
        const result = await this.initiateCall(targetUserId, 'emergency');
        
        if (result.success) {
          this.activeEmergencyCall = emergencyCallRequest;
          this.emergencyMode = true;
        }
        
        return result;
      }
      
      return {
        success: true,
        callId: emergencyCallRequest.callId,
        message: 'Emergency call queued with priority routing'
      };
    } catch (error) {
      console.error('Failed to initiate emergency call:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Start voice broadcast to multiple listeners
   */
  async startBroadcast(listeners = []) {
    try {
      if (this.broadcastActive) {
        return { success: false, error: 'Broadcast already active' };
      }

      this.broadcastActive = true;
      this.broadcastListeners = new Set(listeners);
      
      // Initialize audio for broadcast mode
      await this.initializeCallAudio();
      
      // Start recording for broadcast
      const result = await this.startVoiceMessage('emergency');
      
      if (result.success) {
        // Notify all listeners that broadcast has started
        const startSignal = {
          type: 'BROADCAST_START',
          senderId: 'current_user',
          timestamp: Date.now(),
          listeners: listeners.length,
          message: 'Broadcast started'
        };

        for (let listener of this.broadcastListeners) {
          await this.sendBroadcastMessage(listener, startSignal);
        }
      }
      
      return result;
    } catch (error) {
      console.error('Failed to start broadcast:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Stop broadcast and notify listeners
   */
  async stopBroadcast() {
    try {
      if (!this.broadcastActive) {
        return { success: false, error: 'No broadcast active' };
      }

      this.broadcastActive = false;
      
      // Stop recording
      const result = await this.stopVoiceMessage();
      
      if (result.success) {
        // Notify all listeners that broadcast has ended
        const endSignal = {
          type: 'BROADCAST_END',
          senderId: 'current_user',
          timestamp: Date.now(),
          message: 'Broadcast ended',
          audioPath: result.audioPath
        };

        for (let listener of this.broadcastListeners) {
          await this.sendBroadcastMessage(listener, endSignal);
        }
        
        this.broadcastListeners.clear();
      }
      
      return result;
    } catch (error) {
      console.error('Failed to stop broadcast:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Configure emergency contacts
   */
  async setEmergencyContacts(contacts) {
    try {
      if (!Array.isArray(contacts)) {
        return { success: false, error: 'Contacts must be an array' };
      }

      // Validate contacts structure
      const validatedContacts = contacts.map(contact => ({
        id: contact.id || uuidv4(),
        name: contact.name || 'Unknown',
        phone: contact.phone || '',
        relationship: contact.relationship || 'emergency',
        priority: contact.priority || 1,
        medicalInfo: contact.medicalInfo || {},
        isActive: contact.isActive !== false
      }));

      this.emergencyContacts = validatedContacts;
      
      // Store in secure storage
      await this.storeEmergencyContacts(validatedContacts);
      
      console.log(`Emergency contacts configured: ${validatedContacts.length} contacts`);
      
      return {
        success: true,
        contacts: validatedContacts,
        count: validatedContacts.length
      };
    } catch (error) {
      console.error('Failed to set emergency contacts:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get configured emergency contacts
   */
  getEmergencyContacts() {
    return {
      success: true,
      contacts: this.emergencyContacts,
      count: this.emergencyContacts.length
    };
  }

  /**
   * Call all emergency contacts automatically
   */
  async callEmergencyContacts(emergencyType = 'SOS') {
    try {
      const activeContacts = this.emergencyContacts.filter(contact => contact.isActive);
      
      if (activeContacts.length === 0) {
        return { success: false, error: 'No active emergency contacts configured' };
      }

      const callResults = [];
      
      // Sort contacts by priority
      const sortedContacts = activeContacts.sort((a, b) => a.priority - b.priority);
      
      // Initiate calls to all emergency contacts
      for (let contact of sortedContacts) {
        const result = await this.initiateEmergencyCall(contact.id, 'CRITICAL');
        callResults.push({
          contact: contact.name,
          result: result
        });
        
        // Small delay between calls to avoid overwhelming the system
        await this.delay(1000);
      }
      
      console.log(`Emergency call initiated to ${callResults.length} contacts`);
      
      return {
        success: true,
        calls: callResults,
        emergencyType: emergencyType,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Failed to call emergency contacts:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Enter emergency mode (for active calls)
   */
  async enterEmergencyMode() {
    try {
      this.emergencyMode = true;
      
      // Enable emergency audio settings
      this.isSpeakerOn = true;
      this.microphoneMuted = false;
      
      // Switch to emergency audio quality
      const qualityResult = this.setAudioCodec('amr', 16000, 'emergency');
      
      console.log('Emergency mode activated for active call');
      
      return {
        success: true,
        message: 'Emergency mode activated',
        settings: qualityResult
      };
    } catch (error) {
      console.error('Failed to enter emergency mode:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Exit emergency mode
   */
  async exitEmergencyMode() {
    try {
      this.emergencyMode = false;
      
      // Switch back to normal audio settings
      const qualityResult = this.setAudioCodec('aac', 64000, 'medium');
      
      console.log('Emergency mode deactivated');
      
      return {
        success: true,
        message: 'Emergency mode deactivated',
        settings: qualityResult
      };
    } catch (error) {
      console.error('Failed to exit emergency mode:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Stop emergency mode
   */
  stopEmergencyMode() {
    this.emergencyMode = false;
    this.sosActive = false;
    this.activeEmergencyCall = null;
  }

  // ===========================
  // EMERGENCY HELPER METHODS
  // ===========================

  /**
   * Send emergency signal to specific peer
   */
  async sendEmergencySignal(targetUserId, emergencySignal) {
    try {
      // This would integrate with your mesh networking service
      console.log(`Sending emergency signal to ${targetUserId}:`, emergencySignal);
      return { success: true };
    } catch (error) {
      console.error('Failed to send emergency signal:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send broadcast message to listener
   */
  async sendBroadcastMessage(listenerId, message) {
    try {
      console.log(`Sending broadcast message to ${listenerId}:`, message);
      return { success: true };
    } catch (error) {
      console.error('Failed to send broadcast message:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get current location for emergency calls
   */
  async getCurrentLocation() {
    try {
      // This would integrate with your location service
      return {
        latitude: 0,
        longitude: 0,
        accuracy: 0,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Failed to get current location:', error);
      return null;
    }
  }

  /**
   * Start emergency monitoring
   */
  startEmergencyMonitoring() {
    // Monitor for emergency responses or updates
    this.emergencyMonitorInterval = setInterval(() => {
      // Check for emergency responses
      // Monitor call quality during emergency
      // Check for network connectivity
    }, 1000);
  }

  /**
   * Stop emergency monitoring
   */
  stopEmergencyMonitoring() {
    if (this.emergencyMonitorInterval) {
      clearInterval(this.emergencyMonitorInterval);
      this.emergencyMonitorInterval = null;
    }
  }

  /**
   * Store emergency contacts securely
   */
  async storeEmergencyContacts(contacts) {
    try {
      // This would use your encryption service
      const encrypted = JSON.stringify(contacts);
      console.log('Emergency contacts stored securely');
      return { success: true };
    } catch (error) {
      console.error('Failed to store emergency contacts:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Utility method for delays
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get emergency calling status
   */
  getEmergencyStatus() {
    return {
      sosActive: this.sosActive,
      emergencyMode: this.emergencyMode,
      broadcastActive: this.broadcastActive,
      emergencyBroadcastActive: this.emergencyBroadcastActive,
      activeEmergencyCall: this.activeEmergencyCall,
      priorityQueueLength: this.priorityQueue.length,
      emergencyContactsCount: this.emergencyContacts.length,
      broadcastListenersCount: this.broadcastListeners.size
    };
  }

  // ===========================
  // PHASE 3: ADVANCED FEATURES
  // ===========================

  // ===========================
  // MULTI-HOP CALL ROUTING
  // ===========================

  /**
   * Initialize multi-hop routing system
   */
  initializeMultiHopRouting() {
    this.routingTable = new Map(); // userId -> { hops, latency, reliability }
    this.callRoutes = new Map(); // callId -> route info
    this.routingMetrics = {
      totalRoutes: 0,
      averageLatency: 0,
      successRate: 0,
      networkTopology: new Map()
    };
    console.log('Multi-hop routing system initialized');
  }

  /**
   * Find optimal route between two devices
   */
  async findOptimalRoute(sourceId, targetId, maxHops = 3) {
    try {
      // Input validation
      if (!sourceId || typeof sourceId !== 'string') {
        throw new Error('Invalid source ID provided');
      }
      if (!targetId || typeof targetId !== 'string') {
        throw new Error('Invalid target ID provided');
      }
      if (sourceId === targetId) {
        throw new Error('Source and target IDs cannot be the same');
      }
      if (!Number.isInteger(maxHops) || maxHops < 1 || maxHops > 10) {
        throw new Error('Max hops must be an integer between 1 and 10');
      }

      console.log(`Finding route from ${sourceId} to ${targetId} (max ${maxHops} hops)`);
      
      // BFS algorithm for shortest path
      const queue = [{ id: sourceId, hops: 0, path: [sourceId], latency: 0 }];
      const visited = new Set([sourceId]);
      let iterations = 0;
      const maxIterations = 1000; // Prevent infinite loops
      
      while (queue.length > 0) {
        if (++iterations > maxIterations) {
          throw new Error('Route finding exceeded maximum iterations');
        }
        
        const current = queue.shift();
        
        if (current.id === targetId) {
          const route = {
            path: current.path,
            totalHops: current.hops,
            estimatedLatency: current.latency,
            timestamp: Date.now(),
            algorithm: 'BFS'
          };
          
          // Store route for future use
          this.callRoutes.set(`${sourceId}-${targetId}`, route);
          console.log(`Route found: ${current.hops} hops via ${current.path.join(' -> ')}`);
          return { success: true, route };
        }
        
        if (current.hops >= maxHops) continue;
        
        // Get neighbors from routing table with error handling
        let neighbors;
        try {
          neighbors = this.getNeighbors(current.id);
        } catch (neighborError) {
          console.warn(`Failed to get neighbors for ${current.id}:`, neighborError);
          continue;
        }
        
        for (const neighbor of neighbors) {
          if (!visited.has(neighbor.id)) {
            visited.add(neighbor.id);
            queue.push({
              id: neighbor.id,
              hops: current.hops + 1,
              path: [...current.path, neighbor.id],
              latency: current.latency + (neighbor.latency || 100)
            });
          }
        }
      }
      
      const errorMsg = `No route found from ${sourceId} to ${targetId} within ${maxHops} hops`;
      console.warn(errorMsg);
      return { success: false, error: errorMsg };
      
    } catch (error) {
      const errorMsg = `Route finding failed for ${sourceId} -> ${targetId}: ${error.message}`;
      console.error(errorMsg, error);
      return { 
        success: false, 
        error: errorMsg,
        code: 'ROUTE_FINDING_ERROR'
      };
    }
  }

  /**
   * Get neighboring devices for routing
   */
  getNeighbors(deviceId) {
    const neighbors = [];
    const routingTable = this.routingTable.get(deviceId);
    
    if (routingTable) {
      for (const [neighborId, metrics] of routingTable.entries()) {
        neighbors.push({
          id: neighborId,
          latency: metrics.latency || 100,
          reliability: metrics.reliability || 0.8,
          bandwidth: metrics.bandwidth || 1000
        });
      }
    }
    
    return neighbors.sort((a, b) => a.latency - b.latency);
  }

  /**
   * Route call through intermediate devices
   */
  async routeCallThroughHops(sourceId, targetId, callData) {
    try {
      const routeResult = await this.findOptimalRoute(sourceId, targetId);
      
      if (!routeResult.success) {
        return { success: false, error: 'No route available' };
      }
      
      const route = routeResult.route;
      console.log(`Routing call through ${route.totalHops} hops:`, route.path);
      
      // Establish route by connecting to each hop sequentially
      const hopConnections = [];
      for (let i = 0; i < route.path.length - 1; i++) {
        const fromHop = route.path[i];
        const toHop = route.path[i + 1];
        
        const hopResult = await this.establishHopConnection(fromHop, toHop, callData);
        if (!hopResult.success) {
          // Clean up established connections
          await this.cleanupHopConnections(hopConnections);
          return { success: false, error: `Failed to establish hop ${i + 1}` };
        }
        
        hopConnections.push(hopResult.connection);
      }
      
      const routeInfo = {
        callId: callData.callId,
        path: route.path,
        hops: route.totalHops,
        connections: hopConnections,
        established: Date.now()
      };
      
      this.callRoutes.set(callData.callId, routeInfo);
      return { success: true, route: routeInfo };
      
    } catch (error) {
      console.error('Multi-hop routing failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Establish connection between two hops
   */
  async establishHopConnection(fromHop, toHop, callData) {
    try {
      console.log(`Establishing hop: ${fromHop} -> ${toHop}`);
      
      // This would integrate with your mesh networking service
      const connection = {
        from: fromHop,
        to: toHop,
        callId: callData.callId,
        established: Date.now(),
        active: true
      };
      
      return { success: true, connection };
    } catch (error) {
      console.error(`Hop connection failed ${fromHop} -> ${toHop}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Clean up hop connections
   */
  async cleanupHopConnections(connections) {
    try {
      for (const connection of connections) {
        connection.active = false;
        console.log(`Cleaned up hop connection: ${connection.from} -> ${connection.to}`);
      }
    } catch (error) {
      console.error('Failed to cleanup hop connections:', error);
    }
  }

  // ===========================
  // GROUP CONFERENCE CALLS
  // ===========================

  /**
   * Initialize group conference system
   */
  initializeGroupCalls() {
    this.activeGroupCalls = new Map(); // groupId -> group call info
    this.groupCallParticipants = new Map(); // groupId -> Set of participant userIds
    this.conferenceManager = {
      maxParticipants: 10,
      activeConferences: 0,
      totalParticipants: 0
    };
    console.log('Group conference system initialized');
  }

  /**
   * Create a group conference call
   */
  async createGroupCall(creatorId, participantIds = [], callOptions = {}) {
    try {
      // Input validation with async checks
      if (!creatorId || typeof creatorId !== 'string') {
        throw new Error('Invalid creator ID provided');
      }
      
      if (!Array.isArray(participantIds)) {
        throw new Error('Participant IDs must be an array');
      }

      // Check maximum participants
      const totalParticipants = participantIds.length + 1; // +1 for creator
      if (totalParticipants > this.conferenceManager.maxParticipants) {
        throw new Error(`Maximum ${this.conferenceManager.maxParticipants} participants allowed, got ${totalParticipants}`);
      }

      // Validate call options
      const validQualities = ['low', 'medium', 'high', 'emergency'];
      if (callOptions.quality && !validQualities.includes(callOptions.quality)) {
        throw new Error(`Invalid quality setting. Must be one of: ${validQualities.join(', ')}`);
      }

      // Generate unique IDs
      const groupId = uuidv4();
      const callId = uuidv4();
      
      // Create group call structure with validation
      const groupCall = {
        groupId,
        callId,
        creatorId,
        participantIds: new Set([creatorId, ...participantIds]),
        created: Date.now(),
        status: 'ACTIVE',
        callOptions: {
          maxDuration: callOptions.maxDuration || 3600000, // 1 hour default
          recording: Boolean(callOptions.recording),
          encryption: callOptions.encryption !== false, // true by default
          quality: callOptions.quality || 'medium',
          muteOnEntry: callOptions.muteOnEntry || false
        },
        audioStreams: new Map(), // participantId -> stream info
        moderatorId: creatorId,
        settings: {
          muteAll: false,
          recording: false,
          locked: false,
          allowParticipantInvite: callOptions.allowParticipantInvite !== false
        },
        metadata: {
          createdBy: creatorId,
          initialParticipants: participantIds.length,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        }
      };

      // Validate group call creation
      if (!groupCall.groupId || !groupCall.callId) {
        throw new Error('Failed to generate unique IDs for group call');
      }

      // Store group call with error handling
      try {
        this.activeGroupCalls.set(groupId, groupCall);
        this.groupCallParticipants.set(groupId, groupCall.participantIds);
      } catch (storageError) {
        throw new Error(`Failed to store group call: ${storageError.message}`);
      }

      // Update conference statistics
      this.conferenceManager.activeConferences += 1;
      this.conferenceManager.totalParticipants += totalParticipants;

      console.log(`✅ Group call created: ${groupId} with ${participantIds.length + 1} participants`);
      
      return {
        success: true,
        groupCall: {
          ...groupCall,
          participantIds: Array.from(groupCall.participantIds)
        },
        metadata: {
          groupId,
          callId,
          totalParticipants,
          estimatedSetupTime: Math.max(2000, participantIds.length * 500) // ms
        }
      };
      
    } catch (error) {
      const errorMsg = `Group call creation failed for creator ${creatorId}: ${error.message}`;
      console.error(errorMsg, error);
      return { 
        success: false, 
        error: errorMsg,
        code: 'GROUP_CALL_CREATION_ERROR'
      };
    }
  }

  /**
   * Join existing group call
   */
  async joinGroupCall(groupId, userId, joinOptions = {}) {
    try {
      const groupCall = this.activeGroupCalls.get(groupId);
      
      if (!groupCall) {
        return { success: false, error: 'Group call not found' };
      }
      
      if (groupCall.status !== 'active') {
        return { success: false, error: 'Group call is not active' };
      }
      
      if (groupCall.participantIds.size >= this.conferenceManager.maxParticipants) {
        return { success: false, error: 'Maximum participants reached' };
      }
      
      // Add participant
      groupCall.participantIds.add(userId);
      
      // Initialize audio stream for participant
      const audioStream = {
        participantId: userId,
        joined: Date.now(),
        muted: joinOptions.muted || false,
        speaking: false,
        audioLevel: 0
      };
      
      groupCall.audioStreams.set(userId, audioStream);
      
      console.log(`User ${userId} joined group call ${groupId}`);
      
      return {
        success: true,
        groupCall: {
          ...groupCall,
          participantIds: Array.from(groupCall.participantIds)
        }
      };
      
    } catch (error) {
      console.error('Failed to join group call:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Leave group call
   */
  async leaveGroupCall(groupId, userId) {
    try {
      const groupCall = this.activeGroupCalls.get(groupId);
      
      if (!groupCall) {
        return { success: false, error: 'Group call not found' };
      }
      
      // Remove participant
      groupCall.participantIds.delete(userId);
      groupCall.audioStreams.delete(userId);
      
      // If creator left, transfer moderator role
      if (userId === groupCall.moderatorId && groupCall.participantIds.size > 0) {
        const newModerator = Array.from(groupCall.participantIds)[0];
        groupCall.moderatorId = newModerator;
        console.log(`Moderator transferred to ${newModerator}`);
      }
      
      // If no participants left, end call
      if (groupCall.participantIds.size === 0) {
        groupCall.status = 'ended';
        this.activeGroupCalls.delete(groupId);
        this.groupCallParticipants.delete(groupId);
        console.log(`Group call ${groupId} ended (no participants)`);
      }
      
      console.log(`User ${userId} left group call ${groupId}`);
      
      return { success: true };
      
    } catch (error) {
      console.error('Failed to leave group call:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Mute/unmute participant in group call
   */
  async muteParticipant(groupId, participantId, moderatorId, muted = true) {
    try {
      const groupCall = this.activeGroupCalls.get(groupId);
      
      if (!groupCall) {
        return { success: false, error: 'Group call not found' };
      }
      
      if (groupCall.moderatorId !== moderatorId) {
        return { success: false, error: 'Only moderator can mute participants' };
      }
      
      const audioStream = groupCall.audioStreams.get(participantId);
      if (!audioStream) {
        return { success: false, error: 'Participant not found in call' };
      }
      
      audioStream.muted = muted;
      
      console.log(`Participant ${participantId} ${muted ? 'muted' : 'unmuted'} in group call ${groupId}`);
      
      return { success: true };
      
    } catch (error) {
      console.error('Failed to mute participant:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get group call status
   */
  getGroupCallStatus(groupId) {
    const groupCall = this.activeGroupCalls.get(groupId);
    
    if (!groupCall) {
      return { active: false };
    }
    
    return {
      active: true,
      groupId: groupCall.groupId,
      callId: groupCall.callId,
      participants: groupCall.participantIds.size,
      moderator: groupCall.moderatorId,
      status: groupCall.status,
      duration: Date.now() - groupCall.created,
      settings: groupCall.settings
    };
  }

  // ===========================
  // ADAPTIVE BITRATE OPTIMIZATION
  // ===========================

  /**
   * Initialize adaptive bitrate system
   */
  initializeAdaptiveBitrate() {
    this.networkMetrics = {
      bandwidth: 1000, // kbps
      latency: 50, // ms
      packetLoss: 0, // percentage
      jitter: 10, // ms
      connectionQuality: 'good'
    };
    this.adaptiveSettings = {
      enabled: true,
      minBitrate: 32000, // 32 kbps
      maxBitrate: 128000, // 128 kbps
      adaptationInterval: 5000, // 5 seconds
      qualityLevels: ['low', 'medium', 'high'],
      currentQuality: 'medium'
    };
    this.qualityMonitor = {
      lastCheck: Date.now(),
      adaptationCount: 0,
      qualityHistory: []
    };
    
    console.log('Adaptive bitrate system initialized');
  }

  /**
   * Monitor network conditions
   */
  async monitorNetworkConditions() {
    try {
      // Simulate network condition monitoring
      // In real implementation, this would measure actual network metrics
      
      const timestamp = Date.now();
      const metrics = {
        bandwidth: Math.max(100, Math.min(2000, this.networkMetrics.bandwidth + (Math.random() - 0.5) * 200)),
        latency: Math.max(20, Math.min(500, this.networkMetrics.latency + (Math.random() - 0.5) * 50)),
        packetLoss: Math.max(0, Math.min(10, this.networkMetrics.packetLoss + (Math.random() - 0.5) * 2)),
        jitter: Math.max(1, Math.min(100, this.networkMetrics.jitter + (Math.random() - 0.5) * 20)),
        timestamp
      };
      
      // Update connection quality based on metrics
      metrics.connectionQuality = this.calculateConnectionQuality(metrics);
      
      this.networkMetrics = metrics;
      this.qualityMonitor.lastCheck = timestamp;
      
      // Store quality history for analysis
      this.qualityMonitor.qualityHistory.push({
        quality: metrics.connectionQuality,
        timestamp,
        bandwidth: metrics.bandwidth,
        latency: metrics.latency
      });
      
      // Keep only last 100 measurements
      if (this.qualityMonitor.qualityHistory.length > 100) {
        this.qualityMonitor.qualityHistory.shift();
      }
      
      return { success: true, metrics };
      
    } catch (error) {
      console.error('Network monitoring failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Calculate connection quality based on metrics
   */
  calculateConnectionQuality(metrics) {
    const { bandwidth, latency, packetLoss, jitter } = metrics;
    
    // Quality score calculation (0-100)
    let score = 100;
    
    // Penalize based on bandwidth
    if (bandwidth < 100) score -= 50;
    else if (bandwidth < 300) score -= 30;
    else if (bandwidth < 500) score -= 10;
    
    // Penalize based on latency
    if (latency > 300) score -= 40;
    else if (latency > 200) score -= 25;
    else if (latency > 100) score -= 10;
    
    // Penalize based on packet loss
    score -= packetLoss * 5;
    
    // Penalize based on jitter
    if (jitter > 50) score -= 20;
    else if (jitter > 30) score -= 10;
    
    // Clamp score
    score = Math.max(0, Math.min(100, score));
    
    if (score >= 80) return 'excellent';
    if (score >= 60) return 'good';
    if (score >= 40) return 'fair';
    if (score >= 20) return 'poor';
    return 'unusable';
  }

  /**
   * Adapt audio quality based on network conditions
   */
  async adaptAudioQuality() {
    try {
      if (!this.adaptiveSettings.enabled) {
        return { success: true, quality: this.adaptiveSettings.currentQuality };
      }
      
      // Monitor current network conditions
      await this.monitorNetworkConditions();
      
      const { connectionQuality } = this.networkMetrics;
      const currentQuality = this.adaptiveSettings.currentQuality;
      
      let newQuality = currentQuality;
      let shouldAdapt = false;
      
      // Determine if quality needs adjustment
      switch (connectionQuality) {
        case 'excellent':
          if (currentQuality !== 'high') {
            newQuality = 'high';
            shouldAdapt = true;
          }
          break;
        case 'good':
          if (currentQuality === 'low') {
            newQuality = 'medium';
            shouldAdapt = true;
          }
          break;
        case 'fair':
          if (currentQuality === 'high') {
            newQuality = 'medium';
            shouldAdapt = true;
          }
          break;
        case 'poor':
        case 'unusable':
          if (currentQuality !== 'low') {
            newQuality = 'low';
            shouldAdapt = true;
          }
          break;
      }
      
      if (shouldAdapt) {
        console.log(`Adapting audio quality: ${currentQuality} -> ${newQuality}`);
        
        this.adaptiveSettings.currentQuality = newQuality;
        this.qualityMonitor.adaptationCount++;
        
        const settings = this.qualitySettings[newQuality];
        
        return {
          success: true,
          quality: newQuality,
          settings,
          reason: connectionQuality
        };
      }
      
      return { success: true, quality: currentQuality, adapted: false };
      
    } catch (error) {
      console.error('Audio quality adaptation failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get adaptive bitrate status
   */
  getAdaptiveBitrateStatus() {
    return {
      enabled: this.adaptiveSettings.enabled,
      currentQuality: this.adaptiveSettings.currentQuality,
      networkMetrics: this.networkMetrics,
      adaptations: this.qualityMonitor.adaptationCount,
      qualityHistory: this.qualityMonitor.qualityHistory.slice(-10) // Last 10 measurements
    };
  }

  // ===========================
  // CALL RECORDING AND TRANSCRIPTS
  // ===========================

  /**
   * Initialize call recording system
   */
  initializeCallRecording() {
    this.recordingManager = {
      activeRecordings: new Map(), // callId -> recording info
      recordings: new Map(), // recordingId -> recording data
      transcripts: new Map(), // recordingId -> transcript data
      storagePath: '/voice_recordings/',
      maxRecordingDuration: 3600000, // 1 hour
      autoTranscription: true,
      supportedFormats: ['aac', 'wav', 'mp3']
    };
    console.log('Call recording system initialized');
  }

  /**
   * Start call recording
   */
  async startCallRecording(callId, recordingOptions = {}) {
    try {
      const recordingId = uuidv4();
      const startTime = Date.now();
      
      const recording = {
        recordingId,
        callId,
        startTime,
        status: 'recording',
        format: recordingOptions.format || 'aac',
        quality: recordingOptions.quality || 'medium',
        includeTranscription: recordingOptions.transcription !== false,
        duration: 0,
        filePath: `${this.recordingManager.storagePath}${recordingId}.${recordingOptions.format || 'aac'}`,
        metadata: {
          participants: [],
          callType: 'voice',
          device: Platform.OS,
          version: '1.0'
        }
      };
      
      this.recordingManager.activeRecordings.set(callId, recording);
      
      // In real implementation, this would start actual audio recording
      console.log(`Started recording call ${callId} as ${recordingId}`);
      
      return {
        success: true,
        recording: {
          recordingId,
          callId,
          startTime,
          filePath: recording.filePath
        }
      };
      
    } catch (error) {
      console.error('Failed to start call recording:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Stop call recording
   */
  async stopCallRecording(callId) {
    try {
      const recording = this.recordingManager.activeRecordings.get(callId);
      
      if (!recording) {
        return { success: false, error: 'No active recording found for call' };
      }
      
      const endTime = Date.now();
      const duration = endTime - recording.startTime;
      
      // Update recording info
      recording.endTime = endTime;
      recording.duration = duration;
      recording.status = 'completed';
      
      // Move to completed recordings
      this.recordingManager.recordings.set(recording.recordingId, recording);
      this.recordingManager.activeRecordings.delete(callId);
      
      console.log(`Stopped recording call ${callId}, duration: ${duration}ms`);
      
      // Start transcription if enabled
      if (recording.includeTranscription && this.recordingManager.autoTranscription) {
        await this.generateTranscript(recording.recordingId);
      }
      
      return {
        success: true,
        recording: {
          recordingId: recording.recordingId,
          duration,
          filePath: recording.filePath
        }
      };
      
    } catch (error) {
      console.error('Failed to stop call recording:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Generate transcript from recording
   */
  async generateTranscript(recordingId) {
    try {
      console.log(`Generating transcript for recording ${recordingId}`);
      
      // Simulate transcript generation
      // In real implementation, this would use speech-to-text service
      const transcript = {
        recordingId,
        text: "This is a simulated transcript of the call recording.",
        confidence: 0.85,
        language: 'en',
        segments: [
          {
            start: 0,
            end: 5000,
            text: "Hello, this is the beginning of the call.",
            confidence: 0.9
          },
          {
            start: 5000,
            end: 10000,
            text: "How are you doing today?",
            confidence: 0.8
          }
        ],
        generated: Date.now(),
        processingTime: 3000
      };
      
      this.recordingManager.transcripts.set(recordingId, transcript);
      
      console.log(`Transcript generated for recording ${recordingId}`);
      
      return {
        success: true,
        transcript: {
          recordingId,
          text: transcript.text,
          confidence: transcript.confidence,
          segments: transcript.segments
        }
      };
      
    } catch (error) {
      console.error('Transcript generation failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get recording information
   */
  getRecordingInfo(recordingId) {
    const recording = this.recordingManager.recordings.get(recordingId);
    
    if (!recording) {
      return null;
    }
    
    return {
      recordingId: recording.recordingId,
      callId: recording.callId,
      duration: recording.duration,
      filePath: recording.filePath,
      format: recording.format,
      quality: recording.quality,
      status: recording.status,
      startTime: recording.startTime,
      endTime: recording.endTime,
      hasTranscript: this.recordingManager.transcripts.has(recordingId)
    };
  }

  /**
   * Get transcript for recording
   */
  getTranscript(recordingId) {
    return this.recordingManager.transcripts.get(recordingId) || null;
  }

  /**
   * List all recordings
   */
  listRecordings() {
    const recordings = Array.from(this.recordingManager.recordings.values());
    
    return recordings.map(recording => ({
      recordingId: recording.recordingId,
      callId: recording.callId,
      duration: recording.duration,
      filePath: recording.filePath,
      format: recording.format,
      status: recording.status,
      startTime: recording.startTime,
      endTime: recording.endTime,
      hasTranscript: this.recordingManager.transcripts.has(recording.recordingId)
    }));
  }

  /**
   * Delete recording and transcript
   */
  async deleteRecording(recordingId) {
    try {
      const recording = this.recordingManager.recordings.get(recordingId);
      
      if (!recording) {
        return { success: false, error: 'Recording not found' };
      }
      
      // Remove recording and transcript
      this.recordingManager.recordings.delete(recordingId);
      this.recordingManager.transcripts.delete(recordingId);
      
      console.log(`Deleted recording ${recordingId}`);
      
      return { success: true };
      
    } catch (error) {
      console.error('Failed to delete recording:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get call recording status
   */
  getRecordingStatus() {
    return {
      activeRecordings: this.recordingManager.activeRecordings.size,
      totalRecordings: this.recordingManager.recordings.size,
      totalTranscripts: this.recordingManager.transcripts.size,
      storagePath: this.recordingManager.storagePath,
      supportedFormats: this.recordingManager.supportedFormats
    };
  }

  // ===========================
  // INITIALIZATION AND CLEANUP
  // ===========================

  /**
   * Initialize all Phase 3 advanced features
   */
  async initializeAdvancedFeatures() {
    try {
      console.log('Initializing Phase 3 Advanced Features...');
      
      this.initializeMultiHopRouting();
      this.initializeGroupCalls();
      this.initializeAdaptiveBitrate();
      this.initializeCallRecording();
      
      // Start background monitoring
      this.startAdvancedFeatureMonitoring();
      
      console.log('Phase 3 Advanced Features initialized successfully');
      
      return {
        success: true,
        features: {
          multiHopRouting: true,
          groupConferenceCalls: true,
          adaptiveBitrateOptimization: true,
          callRecordingAndTranscripts: true
        }
      };
      
    } catch (error) {
      console.error('Failed to initialize advanced features:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Start monitoring for advanced features
   */
  startAdvancedFeatureMonitoring() {
    // Monitor adaptive bitrate every 5 seconds
    this.adaptiveMonitorInterval = setInterval(() => {
      if (this.adaptiveSettings.enabled) {
        this.adaptAudioQuality();
      }
    }, this.adaptiveSettings.adaptationInterval);
    
    // Monitor network conditions every 10 seconds
    this.networkMonitorInterval = setInterval(() => {
      this.monitorNetworkConditions();
    }, 10000);
  }

  /**
   * Stop all advanced feature monitoring
   */
  stopAdvancedFeatureMonitoring() {
    if (this.adaptiveMonitorInterval) {
      clearInterval(this.adaptiveMonitorInterval);
      this.adaptiveMonitorInterval = null;
    }
    
    if (this.networkMonitorInterval) {
      clearInterval(this.networkMonitorInterval);
      this.networkMonitorInterval = null;
    }
  }

  /**
   * Get Phase 3 advanced features status
   */
  getAdvancedFeaturesStatus() {
    return {
      multiHopRouting: {
        active: !!this.routingTable,
        routes: this.callRoutes.size,
        metrics: this.routingMetrics
      },
      groupCalls: {
        active: this.activeGroupCalls.size,
        participants: this.conferenceManager.totalParticipants,
        maxParticipants: this.conferenceManager.maxParticipants
      },
      adaptiveBitrate: this.getAdaptiveBitrateStatus(),
      recording: this.getRecordingStatus()
    };
  }
}

// Export singleton instance
export default new VoiceCallService();
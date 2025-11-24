import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  Dimensions,
  TouchableOpacity,
  Animated,
  Modal,
  ScrollView
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {
  selectCurrentCall,
  selectIsCallActive,
  selectIsIncomingCall,
  selectIncomingCall,
  selectIsSpeakerOn,
  selectMicrophoneMuted,
  selectAudioLevel,
  selectCallQuality,
  selectCallScreenVisible,
  selectIsInitiatingCall,
  selectIsAnsweringCall,
  selectIsEndingCall,
  selectVoiceCallError,
  selectCallParticipants,
  selectAvailableCodecs,
  clearIncomingCall,
  setCallScreenVisible,
  answerVoiceCall,
  endVoiceCall,
  toggleSpeaker,
  toggleMicrophone,
  updateAudioLevel,
  updateCallQuality,
  setAvailableCodecs,
  clearError
} from '../../store/slices/voiceCallSlice';
import VoiceCallService from '../../services/VoiceCallService';

const { width, height } = Dimensions.get('window');

const VoiceCallScreen = () => {
  const dispatch = useDispatch();
  
  // Redux state
  const currentCall = useSelector(selectCurrentCall);
  const isCallActive = useSelector(selectIsCallActive);
  const isIncomingCall = useSelector(selectIsIncomingCall);
  const incomingCall = useSelector(selectIncomingCall);
  const isSpeakerOn = useSelector(selectIsSpeakerOn);
  const microphoneMuted = useSelector(selectMicrophoneMuted);
  const audioLevel = useSelector(selectAudioLevel);
  const callQuality = useSelector(selectCallQuality);
  const callScreenVisible = useSelector(selectCallScreenVisible);
  const isInitiatingCall = useSelector(selectIsInitiatingCall);
  const isAnsweringCall = useSelector(selectIsAnsweringCall);
  const isEndingCall = useSelector(selectIsEndingCall);
  const error = useSelector(selectVoiceCallError);
  const callParticipants = useSelector(selectCallParticipants);
  const availableCodecs = useSelector(selectAvailableCodecs);
  
  // Local state
  const [callDuration, setCallDuration] = useState(0);
  const [showCallMenu, setShowCallMenu] = useState(false);
  const [audioWaveform, setAudioWaveform] = useState(new Array(20).fill(0));
  const [animatedValue] = useState(new Animated.Value(0));

  // Animation for call screen
  const fadeIn = () => {
    Animated.timing(animatedValue, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const fadeOut = () => {
    Animated.timing(animatedValue, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  // Initialize on mount
  useEffect(() => {
    if (callScreenVisible) {
      fadeIn();
      
      // Load available audio codecs
      const codecs = VoiceCallService.getAvailableCodecs();
      dispatch(setAvailableCodecs(codecs));
      
      // Start monitoring audio levels
      startAudioLevelMonitoring();
      
      // Start quality monitoring
      startQualityMonitoring();
    } else {
      fadeOut();
      stopAudioLevelMonitoring();
      stopQualityMonitoring();
    }

    return () => {
      stopAudioLevelMonitoring();
      stopQualityMonitoring();
    };
  }, [callScreenVisible]);

  // Call duration timer
  useEffect(() => {
    let interval;
    
    if (isCallActive && currentCall) {
      interval = setInterval(() => {
        const duration = Math.floor((Date.now() - currentCall.startTime) / 1000);
        setCallDuration(duration);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isCallActive, currentCall]);

  // Audio level monitoring
  const startAudioLevelMonitoring = () => {
    const audioLevelListener = require('react-native').DeviceEventEmitter.addListener(
      'audioLevelChange',
      (data) => {
        dispatch(updateAudioLevel({ level: data.level }));
        updateAudioWaveform(data.level);
      }
    );
  };

  const stopAudioLevelMonitoring = () => {
    // In real implementation, remove listener
  };

  // Quality monitoring
  const startQualityMonitoring = () => {
    const qualityListener = require('react-native').DeviceEventEmitter.addListener(
      'callQualityUpdate',
      (data) => {
        dispatch(updateCallQuality(data));
      }
    );
  };

  const stopQualityMonitoring = () => {
    // In real implementation, remove listener
  };

  // Update audio waveform visualization
  const updateAudioWaveform = (level) => {
    const newWaveform = audioWaveform.map(() => Math.random() * level / 100);
    setAudioWaveform(newWaveform);
  };

  // Handle answer call
  const handleAnswerCall = async () => {
    if (!incomingCall) return;
    
    try {
      await dispatch(answerVoiceCall({ callId: incomingCall.id })).unwrap();
      dispatch(setCallScreenVisible(true));
    } catch (error) {
      Alert.alert('Call Error', error);
    }
  };

  // Handle end call
  const handleEndCall = async () => {
    try {
      await dispatch(endVoiceCall()).unwrap();
      dispatch(setCallScreenVisible(false));
    } catch (error) {
      Alert.alert('Call Error', error);
    }
  };

  // Handle reject call
  const handleRejectCall = () => {
    dispatch(clearIncomingCall());
    dispatch(setCallScreenVisible(false));
  };

  // Handle toggle speaker
  const handleToggleSpeaker = () => {
    dispatch(toggleSpeaker());
  };

  // Handle toggle microphone
  const handleToggleMicrophone = () => {
    dispatch(toggleMicrophone());
  };

  // Format call duration
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Get quality color
  const getQualityColor = (quality) => {
    switch (quality) {
      case 'good': return '#4CAF50';
      case 'fair': return '#FF9800';
      case 'poor': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  // Audio waveform component
  const AudioWaveform = ({ level }) => (
    <View style={styles.waveformContainer}>
      {audioWaveform.map((height, index) => (
        <View
          key={index}
          style={[
            styles.waveformBar,
            {
              height: Math.max(4, height * 100),
              backgroundColor: microphoneMuted ? '#9E9E9E' : getQualityColor(callQuality)
            }
          ]}
        />
      ))}
    </View>
  );

  // Call quality indicator
  const CallQualityIndicator = () => (
    <View style={styles.qualityIndicator}>
      <Icon name="signal-cellular-alt" size={20} color={getQualityColor(callQuality)} />
      <Text style={[styles.qualityText, { color: getQualityColor(callQuality) }]}>
        {callQuality.toUpperCase()}
      </Text>
    </View>
  );

  // Audio level indicator
  const AudioLevelIndicator = () => (
    <View style={styles.levelIndicator}>
      <Icon name="graphic-eq" size={20} color={microphoneMuted ? '#9E9E9E' : '#2196F3'} />
      <Text style={styles.levelText}>
        {Math.round(audioLevel)}%
      </Text>
    </View>
  );

  // Loading overlay
  if (isInitiatingCall || isAnsweringCall || isEndingCall) {
    return (
      <Modal visible={callScreenVisible} transparent animationType="fade">
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingContainer}>
            <Icon name="call" size={48} color="#2196F3" />
            <Text style={styles.loadingText}>
              {isInitiatingCall && 'Calling...'}
              {isAnsweringCall && 'Connecting...'}
              {isEndingCall && 'Ending call...'}
            </Text>
          </View>
        </View>
      </Modal>
    );
  }

  // Incoming call interface
  if (isIncomingCall && incomingCall && callScreenVisible) {
    return (
      <Modal visible={callScreenVisible} transparent animationType="fade">
        <View style={styles.container}>
          <Animated.View 
            style={[
              styles.incomingCallContainer,
              { opacity: animatedValue }
            ]}
          >
            {/* Background gradient */}
            <View style={styles.background} />
            
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.incomingText}>Incoming Call</Text>
              <CallQualityIndicator />
            </View>

            {/* Caller info */}
            <View style={styles.callerInfo}>
              <View style={styles.avatar}>
                <Icon name="person" size={60} color="#FFFFFF" />
              </View>
              <Text style={styles.callerName}>
                {incomingCall.initiator || 'Unknown'}
              </Text>
              <Text style={styles.callType}>
                {incomingCall.type || 'Voice'} Call
              </Text>
              <Text style={styles.callTime}>
                {new Date(incomingCall.timestamp).toLocaleTimeString()}
              </Text>
            </View>

            {/* Audio waveform */}
            <AudioWaveform level={audioLevel} />

            {/* Control buttons */}
            <View style={styles.controls}>
              <TouchableOpacity
                style={[styles.controlButton, styles.rejectButton]}
                onPress={handleRejectCall}
              >
                <Icon name="call-end" size={30} color="#FFFFFF" />
                <Text style={styles.controlButtonText}>Decline</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.controlButton, styles.answerButton]}
                onPress={handleAnswerCall}
                disabled={isAnsweringCall}
              >
                <Icon name="call" size={30} color="#FFFFFF" />
                <Text style={styles.controlButtonText}>Answer</Text>
              </TouchableOpacity>
            </View>

            {/* Call info */}
            <View style={styles.callInfo}>
              <AudioLevelIndicator />
              <Text style={styles.callInfoText}>
                Tap to answer this {incomingCall.type || 'voice'} call
              </Text>
            </View>
          </Animated.View>
        </View>
      </Modal>
    );
  }

  // Active call interface
  if (isCallActive && currentCall && callScreenVisible) {
    return (
      <Modal visible={callScreenVisible} transparent animationType="fade">
        <View style={styles.container}>
          <Animated.View 
            style={[
              styles.activeCallContainer,
              { opacity: animatedValue }
            ]}
          >
            {/* Background */}
            <View style={styles.activeBackground} />
            
            {/* Header */}
            <View style={styles.activeHeader}>
              <View style={styles.headerLeft}>
                <Text style={styles.activeCallText}>Active Call</Text>
                <Text style={styles.callDuration}>{formatDuration(callDuration)}</Text>
              </View>
              <View style={styles.headerRight}>
                <CallQualityIndicator />
                <AudioLevelIndicator />
              </View>
            </View>

            {/* Participant info */}
            <View style={styles.participantInfo}>
              <View style={styles.participantAvatar}>
                <Icon name="person" size={80} color="#FFFFFF" />
              </View>
              <Text style={styles.participantName}>
                {callParticipants[0] || 'Unknown'}
              </Text>
              <Text style={styles.callStatus}>
                {microphoneMuted ? 'Muted' : 'Speaking'}
              </Text>
              
              {/* Participants count (for future group calls) */}
              {callParticipants.length > 1 && (
                <Text style={styles.participantsCount}>
                  {callParticipants.length} participants
                </Text>
              )}
            </View>

            {/* Audio waveform */}
            <AudioWaveform level={audioLevel} />

            {/* Emergency info (if applicable) */}
            {currentCall.type === 'emergency' && (
              <View style={styles.emergencyInfo}>
                <Icon name="warning" size={24} color="#F44336" />
                <Text style={styles.emergencyText}>
                  Emergency Call in Progress
                </Text>
              </View>
            )}

            {/* Main control buttons */}
            <View style={styles.mainControls}>
              <TouchableOpacity
                style={styles.menuButton}
                onPress={() => setShowCallMenu(true)}
              >
                <Icon name="more-vert" size={24} color="#FFFFFF" />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.controlButton,
                  styles.endCallButton,
                  { width: 80, height: 80, borderRadius: 40 }
                ]}
                onPress={handleEndCall}
              >
                <Icon name="call-end" size={35} color="#FFFFFF" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.infoButton}
                onPress={() => {/* Handle info */}}
              >
                <Icon name="info" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Secondary controls */}
            <View style={styles.secondaryControls}>
              <TouchableOpacity
                style={[
                  styles.controlButton,
                  microphoneMuted && styles.mutedButton
                ]}
                onPress={handleToggleMicrophone}
              >
                <Icon 
                  name={microphoneMuted ? 'mic-off' : 'mic'} 
                  size={28} 
                  color={microphoneMuted ? '#F44336' : '#FFFFFF'} 
                />
                <Text style={styles.controlButtonText}>
                  {microphoneMuted ? 'Unmute' : 'Mute'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.controlButton,
                  isSpeakerOn && styles.speakerButton
                ]}
                onPress={handleToggleSpeaker}
              >
                <Icon 
                  name={isSpeakerOn ? 'speaker' : 'speaker-phone'} 
                  size={28} 
                  color={isSpeakerOn ? '#2196F3' : '#FFFFFF'} 
                />
                <Text style={styles.controlButtonText}>
                  {isSpeakerOn ? 'Speaker' : 'Phone'}
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>
    );
  }

  // Error display
  if (error && callScreenVisible) {
    return (
      <Modal visible={callScreenVisible} transparent animationType="fade">
        <View style={styles.container}>
          <View style={styles.errorContainer}>
            <Icon name="error" size={48} color="#F44336" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity
              style={styles.errorButton}
              onPress={() => dispatch(clearError())}
            >
              <Text style={styles.errorButtonText}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  loadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 18,
    marginTop: 16,
  },
  incomingCallContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeCallContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  },
  activeBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'linear-gradient(135deg, #2196F3 0%, #1976D2 100%)',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  incomingText: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 8,
  },
  activeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 60,
  },
  headerLeft: {
    flex: 1,
  },
  activeCallText: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  callDuration: {
    fontSize: 16,
    color: '#E3F2FD',
    marginTop: 4,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  callerInfo: {
    alignItems: 'center',
    marginBottom: 40,
  },
  participantInfo: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  participantAvatar: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  callerName: {
    fontSize: 28,
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 8,
  },
  participantName: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 8,
  },
  callType: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 4,
  },
  callTime: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  callStatus: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 4,
  },
  participantsCount: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
    height: 40,
    gap: 2,
  },
  waveformBar: {
    width: 3,
    borderRadius: 2,
    minHeight: 4,
  },
  qualityIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  qualityText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  levelIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  levelText: {
    fontSize: 12,
    color: '#E3F2FD',
    marginLeft: 4,
  },
  emergencyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(244, 67, 54, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 20,
    gap: 8,
  },
  emergencyText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 40,
    marginBottom: 40,
  },
  mainControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
    paddingHorizontal: 40,
  },
  secondaryControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  controlButton: {
    alignItems: 'center',
    paddingVertical: 12,
    minWidth: 80,
  },
  menuButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  answerButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 50,
  },
  rejectButton: {
    backgroundColor: '#F44336',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 50,
  },
  endCallButton: {
    backgroundColor: '#F44336',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mutedButton: {
    opacity: 0.7,
  },
  speakerButton: {
    opacity: 0.7,
  },
  controlButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  callInfo: {
    alignItems: 'center',
    marginTop: 20,
  },
  callInfoText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    marginTop: 8,
  },
  errorContainer: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    margin: 40,
    borderRadius: 12,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#333333',
    textAlign: 'center',
    marginVertical: 16,
  },
  errorButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 6,
  },
  errorButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default VoiceCallScreen;
import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
  Animated,
  Modal,
  FlatList,
  Image
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {
  selectIsRecording,
  selectRecordingQuality,
  selectVoiceMessages,
  selectVoiceMessageScreenVisible,
  selectAudioLevel,
  selectVoiceCallError,
  startVoiceMessage,
  stopVoiceMessage,
  setVoiceMessageScreenVisible,
  addVoiceMessage,
  removeVoiceMessage,
  clearError,
  selectAvailableCodecs
} from '../../store/slices/voiceCallSlice';
import VoiceCallService from '../../services/VoiceCallService';

const { width, height } = Dimensions.get('window');

const VoiceMessageScreen = () => {
  const dispatch = useDispatch();
  
  // Redux state
  const isRecording = useSelector(selectIsRecording);
  const recordingQuality = useSelector(selectRecordingQuality);
  const voiceMessages = useSelector(selectVoiceMessages);
  const voiceMessageScreenVisible = useSelector(selectVoiceMessageScreenVisible);
  const audioLevel = useSelector(selectAudioLevel);
  const error = useSelector(selectVoiceCallError);
  const availableCodecs = useSelector(selectAvailableCodecs);
  
  // Local state
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [selectedQuality, setSelectedQuality] = useState('medium');
  const [showQualitySelector, setShowQualitySelector] = useState(false);
  const [recordingWaveform] = useState(new Array(30).fill(0));
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [isPlayingMessage, setIsPlayingMessage] = useState(null);
  const [animatedValue] = useState(new Animated.Value(0));
  const recordingTimer = useRef(null);

  // Animation for recording button
  const pulseAnimation = () => {
    Animated.sequence([
      Animated.timing(animatedValue, {
        toValue: 1.1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(animatedValue, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Initialize on mount
  useEffect(() => {
    if (voiceMessageScreenVisible) {
      // Animation entrance
      Animated.timing(animatedValue, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(animatedValue, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [voiceMessageScreenVisible]);

  // Recording timer
  useEffect(() => {
    if (isRecording) {
      recordingTimer.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
        updateRecordingWaveform();
      }, 100);
    } else {
      if (recordingTimer.current) {
        clearInterval(recordingTimer.current);
        recordingTimer.current = null;
      }
      setRecordingDuration(0);
    }

    return () => {
      if (recordingTimer.current) {
        clearInterval(recordingTimer.current);
      }
    };
  }, [isRecording]);

  // Update recording waveform
  const updateRecordingWaveform = () => {
    // Simulate real-time audio level updates
    const newWaveform = recordingWaveform.map(() => Math.random() * (audioLevel / 100));
    // In real implementation, this would update the waveform in state
  };

  // Handle start recording
  const handleStartRecording = async () => {
    try {
      await dispatch(startVoiceMessage({ quality: selectedQuality })).unwrap();
      pulseAnimation();
    } catch (error) {
      Alert.alert('Recording Error', error);
    }
  };

  // Handle stop recording
  const handleStopRecording = async () => {
    try {
      const result = await dispatch(stopVoiceMessage()).unwrap();
      
      // Add the voice message to history
      dispatch(addVoiceMessage({
        audioPath: result.audioPath,
        duration: result.duration,
        quality: selectedQuality,
        timestamp: result.timestamp,
        type: 'outgoing'
      }));
      
    } catch (error) {
      Alert.alert('Recording Error', error);
    }
  };

  // Handle play voice message
  const handlePlayMessage = async (message) => {
    try {
      if (isPlayingMessage === message.id) {
        // Stop playback
        setIsPlayingMessage(null);
        await VoiceCallService.stopPlayer();
      } else {
        // Start playback
        setIsPlayingMessage(message.id);
        const result = await VoiceCallService.playVoiceMessage(
          message.audioPath,
          message.encrypted || false
        );
        
        if (result.success) {
          result.sound.setNumberOfLoops(-1); // Loop until stopped
        } else {
          Alert.alert('Playback Error', result.error);
          setIsPlayingMessage(null);
        }
      }
    } catch (error) {
      Alert.alert('Playback Error', error.message);
      setIsPlayingMessage(null);
    }
  };

  // Handle delete message
  const handleDeleteMessage = (messageId) => {
    Alert.alert(
      'Delete Message',
      'Are you sure you want to delete this voice message?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => dispatch(removeVoiceMessage(messageId))
        }
      ]
    );
  };

  // Handle quality change
  const handleQualityChange = (quality) => {
    setSelectedQuality(quality);
    setShowQualitySelector(false);
  };

  // Format duration
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Format time
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  // Get quality color
  const getQualityColor = (quality) => {
    switch (quality) {
      case 'high': return '#4CAF50';
      case 'medium': return '#FF9800';
      case 'low': return '#2196F3';
      case 'emergency': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  // Recording waveform component
  const RecordingWaveform = ({ level, isRecording }) => (
    <View style={styles.waveformContainer}>
      {recordingWaveform.map((_, index) => (
        <View
          key={index}
          style={[
            styles.waveformBar,
            {
              height: Math.max(2, (recordingWaveform[index] * 50) + 2),
              backgroundColor: isRecording ? '#4CAF50' : '#9E9E9E',
              opacity: isRecording ? 1 : 0.3
            }
          ]}
        />
      ))}
    </View>
  );

  // Voice message item component
  const VoiceMessageItem = ({ message, isPlaying }) => (
    <View style={[
      styles.messageItem,
      message.type === 'outgoing' ? styles.outgoingMessage : styles.incomingMessage
    ]}>
      <View style={styles.messageContent}>
        <View style={styles.messageHeader}>
          <Icon 
            name={isPlaying ? "pause" : "play-arrow"} 
            size={20} 
            color="#FFFFFF" 
          />
          <Text style={styles.messageDuration}>
            {formatDuration(message.duration)}
          </Text>
          <Text style={[
            styles.messageQuality,
            { color: getQualityColor(message.quality) }
          ]}>
            {message.quality.toUpperCase()}
          </Text>
        </View>
        
        <View style={styles.messageWaveform}>
          {Array.from({ length: 20 }).map((_, index) => (
            <View
              key={index}
              style={[
                styles.messageWaveformBar,
                {
                  height: Math.random() * 20 + 5,
                  backgroundColor: isPlaying ? '#4CAF50' : '#FFFFFF',
                  opacity: 0.7
                }
              ]}
            />
          ))}
        </View>
        
        <View style={styles.messageFooter}>
          <Text style={styles.messageTime}>
            {formatTime(message.timestamp)}
          </Text>
          <Text style={styles.messageStatus}>
            {message.type === 'outgoing' ? 'Sent' : 'Received'}
          </Text>
        </View>
      </View>
      
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteMessage(message.id)}
      >
        <Icon name="delete" size={16} color="#F44336" />
      </TouchableOpacity>
    </View>
  );

  // Quality selector component
  const QualitySelector = () => (
    <Modal
      visible={showQualitySelector}
      transparent
      animationType="slide"
      onRequestClose={() => setShowQualitySelector(false)}
    >
      <View style={styles.qualitySelectorOverlay}>
        <View style={styles.qualitySelector}>
          <View style={styles.qualitySelectorHeader}>
            <Text style={styles.qualitySelectorTitle}>Audio Quality</Text>
            <TouchableOpacity onPress={() => setShowQualitySelector(false)}>
              <Icon name="close" size={24} color="#666666" />
            </TouchableOpacity>
          </View>
          
          {Object.entries(availableCodecs).map(([key, codec]) => (
            <TouchableOpacity
              key={key}
              style={[
                styles.qualityOption,
                selectedQuality === key && styles.selectedQuality
              ]}
              onPress={() => handleQualityChange(key)}
            >
              <View style={styles.qualityInfo}>
                <Text style={styles.qualityName}>{codec.name}</Text>
                <Text style={styles.qualityDescription}>{codec.description}</Text>
                <Text style={styles.qualityBitness}>
                  Quality: {codec.quality} | Bitrates: {codec.bitrates.join(', ')}
                </Text>
              </View>
              <View style={[
                styles.qualityIndicator,
                { backgroundColor: getQualityColor(codec.quality) }
              ]} />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Modal>
  );

  return (
    <Modal 
      visible={voiceMessageScreenVisible} 
      animationType="slide"
      onRequestClose={() => dispatch(setVoiceMessageScreenVisible(false))}
    >
      <View style={styles.container}>
        <Animated.View 
          style={[
            styles.screen,
            { opacity: animatedValue }
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => dispatch(setVoiceMessageScreenVisible(false))}
            >
              <Icon name="arrow-back" size={24} color="#333333" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Voice Messages</Text>
            <TouchableOpacity
              onPress={() => setShowQualitySelector(true)}
            >
              <Icon name="settings" size={24} color="#333333" />
            </TouchableOpacity>
          </View>

          {/* Messages list */}
          <FlatList
            data={voiceMessages}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
              <VoiceMessageItem 
                message={item} 
                isPlaying={isPlayingMessage === item.id}
              />
            )}
            contentContainerStyle={styles.messagesList}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Icon name="mic" size={64} color="#CCCCCC" />
                <Text style={styles.emptyStateText}>
                  No voice messages yet
                </Text>
                <Text style={styles.emptyStateSubtext}>
                  Hold the microphone button to record
                </Text>
              </View>
            }
          />

          {/* Recording interface */}
          <View style={styles.recordingInterface}>
            {/* Recording duration */}
            {isRecording && (
              <View style={styles.recordingDuration}>
                <Icon name="fiber-manual-record" size={16} color="#F44336" />
                <Text style={styles.durationText}>
                  {formatDuration(recordingDuration)}
                </Text>
              </View>
            )}

            {/* Audio level indicator */}
            {isRecording && (
              <View style={styles.levelContainer}>
                <Text style={styles.levelText}>
                  Audio: {Math.round(audioLevel)}%
                </Text>
                <View style={styles.levelBar}>
                  <View 
                    style={[
                      styles.levelFill,
                      { 
                        width: `${Math.min(audioLevel, 100)}%`,
                        backgroundColor: audioLevel < 20 ? '#F44336' : 
                                       audioLevel < 60 ? '#FF9800' : '#4CAF50'
                      }
                    ]}
                  />
                </View>
              </View>
            )}

            {/* Recording waveform */}
            <RecordingWaveform 
              level={audioLevel} 
              isRecording={isRecording}
            />

            {/* Recording button */}
            <TouchableOpacity
              style={[
                styles.recordingButton,
                isRecording && styles.recordingButtonActive,
                { transform: [{ scale: animatedValue }] }
              ]}
              onPressIn={handleStartRecording}
              onPressOut={handleStopRecording}
              disabled={isRecording && recordingDuration < 2}
            >
              <Icon 
                name={isRecording ? "stop" : "mic"} 
                size={32} 
                color="#FFFFFF" 
              />
            </TouchableOpacity>

            {/* Recording hint */}
            <Text style={styles.recordingHint}>
              {isRecording ? 'Release to stop recording' : 'Hold to record message'}
            </Text>
          </View>

          {/* Quality selector */}
          <QualitySelector />
        </Animated.View>
      </View>

      {/* Error display */}
      {error && (
        <Modal visible={!!error} transparent animationType="fade">
          <View style={styles.errorOverlay}>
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
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
  },
  messagesList: {
    flexGrow: 1,
    padding: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#999999',
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#CCCCCC',
    marginTop: 8,
    textAlign: 'center',
  },
  messageItem: {
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  outgoingMessage: {
    justifyContent: 'flex-end',
  },
  incomingMessage: {
    justifyContent: 'flex-start',
  },
  messageContent: {
    maxWidth: '80%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  messageDuration: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  messageQuality: {
    fontSize: 10,
    fontWeight: '600',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  messageWaveform: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    height: 20,
    gap: 1,
  },
  messageWaveformBar: {
    width: 2,
    borderRadius: 1,
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  messageTime: {
    fontSize: 12,
    color: '#999999',
  },
  messageStatus: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '600',
  },
  deleteButton: {
    marginLeft: 8,
    padding: 8,
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    borderRadius: 20,
  },
  recordingInterface: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    alignItems: 'center',
  },
  recordingDuration: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  durationText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F44336',
    marginLeft: 4,
  },
  levelContainer: {
    width: '100%',
    marginBottom: 16,
  },
  levelText: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 4,
    textAlign: 'center',
  },
  levelBar: {
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  levelFill: {
    height: '100%',
    borderRadius: 2,
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
    height: 40,
    gap: 1,
  },
  waveformBar: {
    width: 3,
    borderRadius: 1.5,
    minHeight: 2,
  },
  recordingButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  recordingButtonActive: {
    backgroundColor: '#F44336',
    shadowColor: '#F44336',
  },
  recordingHint: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
  qualitySelectorOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  qualitySelector: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    maxHeight: height * 0.7,
  },
  qualitySelectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  qualitySelectorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
  },
  qualityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F8F8F8',
  },
  selectedQuality: {
    backgroundColor: '#E3F2FD',
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  qualityInfo: {
    flex: 1,
  },
  qualityName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  qualityDescription: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 2,
  },
  qualityBitness: {
    fontSize: 12,
    color: '#999999',
  },
  qualityIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  errorOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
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

export default VoiceMessageScreen;
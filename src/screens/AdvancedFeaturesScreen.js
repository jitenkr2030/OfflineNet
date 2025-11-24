import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  RefreshControl,
  TextInput
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';

import {
  initializeAdvancedFeatures,
  adaptAudioQuality,
  monitorNetworkConditions,
  createGroupCall,
  joinGroupCall,
  leaveGroupCall,
  startCallRecording,
  stopCallRecording,
  deleteRecording,
  generateTranscript
} from '../store/slices/voiceCallSlice';

import {
  selectAdvancedFeaturesEnabled,
  selectIsInitializingAdvancedFeatures,
  selectAdaptiveQuality,
  selectNetworkMetrics,
  selectConnectionQuality,
  selectGroupCalls,
  selectActiveGroupCalls,
  selectIsCreatingGroupCall,
  selectRecordingActive,
  selectActiveRecordings,
  selectRecordings,
  selectTranscripts,
  selectIsStartingRecording,
  selectAdvancedFeaturesStatus,
  selectMultiHopActive,
  selectActiveRoutes
} from '../store/slices/voiceCallSlice';

import { colors } from '../constants/colors';
import { config } from '../constants/config';

const AdvancedFeaturesScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  
  // Redux state
  const advancedFeaturesEnabled = useSelector(selectAdvancedFeaturesEnabled);
  const isInitializing = useSelector(selectIsInitializingAdvancedFeatures);
  const adaptiveQuality = useSelector(selectAdaptiveQuality);
  const networkMetrics = useSelector(selectNetworkMetrics);
  const connectionQuality = useSelector(selectConnectionQuality);
  const groupCalls = useSelector(selectGroupCalls);
  const activeGroupCalls = useSelector(selectActiveGroupCalls);
  const isCreatingGroupCall = useSelector(selectIsCreatingGroupCall);
  const recordingActive = useSelector(selectRecordingActive);
  const activeRecordings = useSelector(selectActiveRecordings);
  const recordings = useSelector(selectRecordings);
  const transcripts = useSelector(selectTranscripts);
  const isStartingRecording = useSelector(selectIsStartingRecording);
  const advancedFeaturesStatus = useSelector(selectAdvancedFeaturesStatus);
  const multiHopActive = useSelector(selectMultiHopActive);
  const activeRoutes = useSelector(selectActiveRoutes);
  
  // Local state
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateGroupCall, setShowCreateGroupCall] = useState(false);
  const [groupCallParticipants, setGroupCallParticipants] = useState('');
  const [recordingOptions, setRecordingOptions] = useState({
    format: 'aac',
    quality: 'medium',
    transcription: true
  });

  // Initialize advanced features on mount
  useEffect(() => {
    handleInitializeAdvancedFeatures();
  }, []);

  const handleInitializeAdvancedFeatures = async () => {
    try {
      await dispatch(initializeAdvancedFeatures()).unwrap();
      Alert.alert('Success', 'Advanced features initialized successfully');
    } catch (error) {
      Alert.alert('Error', `Failed to initialize advanced features: ${error}`);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await dispatch(monitorNetworkConditions()).unwrap();
    } finally {
      setRefreshing(false);
    }
  };

  const handleAdaptQuality = async () => {
    try {
      await dispatch(adaptAudioQuality()).unwrap();
    } catch (error) {
      Alert.alert('Error', `Failed to adapt audio quality: ${error}`);
    }
  };

  const handleCreateGroupCall = async () => {
    if (!groupCallParticipants.trim()) {
      Alert.alert('Error', 'Please enter participant IDs');
      return;
    }

    try {
      const participantIds = groupCallParticipants.split(',').map(id => id.trim()).filter(id => id);
      await dispatch(createGroupCall({
        creatorId: 'current_user_id', // Would be actual user ID
        participantIds,
        callOptions: {
          maxDuration: 3600000,
          recording: true,
          encryption: true,
          quality: adaptiveQuality
        }
      })).unwrap();
      
      setShowCreateGroupCall(false);
      setGroupCallParticipants('');
      Alert.alert('Success', 'Group call created successfully');
    } catch (error) {
      Alert.alert('Error', `Failed to create group call: ${error}`);
    }
  };

  const handleStartRecording = async () => {
    try {
      await dispatch(startCallRecording({
        callId: 'current_call_id', // Would be actual call ID
        recordingOptions
      })).unwrap();
      Alert.alert('Success', 'Call recording started');
    } catch (error) {
      Alert.alert('Error', `Failed to start recording: ${error}`);
    }
  };

  const handleStopRecording = async () => {
    try {
      await dispatch(stopCallRecording({
        callId: 'current_call_id' // Would be actual call ID
      })).unwrap();
      Alert.alert('Success', 'Call recording stopped');
    } catch (error) {
      Alert.alert('Error', `Failed to stop recording: ${error}`);
    }
  };

  const handleDeleteRecording = (recordingId) => {
    Alert.alert(
      'Delete Recording',
      'Are you sure you want to delete this recording?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => dispatch(deleteRecording({ recordingId }))
        }
      ]
    );
  };

  const getQualityColor = (quality) => {
    switch (quality) {
      case 'excellent':
      case 'high':
        return colors.success;
      case 'good':
      case 'medium':
        return colors.warning;
      case 'fair':
      case 'low':
        return colors.error;
      default:
        return colors.textSecondary;
    }
  };

  const renderQualityIndicator = (quality, label) => (
    <View style={styles.qualityIndicator}>
      <Text style={[styles.qualityText, { color: getQualityColor(quality) }]}>
        {quality.toUpperCase()}
      </Text>
      <Text style={styles.qualityLabel}>{label}</Text>
    </View>
  );

  const renderMultiHopSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Multi-Hop Call Routing</Text>
      <View style={styles.featureCard}>
        <View style={styles.featureHeader}>
          <Icon name="route" size={24} color={colors.primary} />
          <Text style={styles.featureTitle}>Route Optimization</Text>
          <Switch
            value={multiHopActive}
            onValueChange={() => {}}
            disabled
          />
        </View>
        <Text style={styles.featureDescription}>
          Automatically find optimal paths between devices for better call quality
        </Text>
        {activeRoutes.length > 0 && (
          <View style={styles.routesInfo}>
            <Text style={styles.routesText}>
              Active Routes: {activeRoutes.length}
            </Text>
          </View>
        )}
      </View>
    </View>
  );

  const renderGroupCallsSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Group Conference Calls</Text>
      
      <View style={styles.featureCard}>
        <View style={styles.featureHeader}>
          <Icon name="group" size={24} color={colors.primary} />
          <Text style={styles.featureTitle}>Active Group Calls</Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => setShowCreateGroupCall(!showCreateGroupCall)}
          >
            <Text style={styles.createButtonText}>Create</Text>
          </TouchableOpacity>
        </View>
        
        <Text style={styles.featureDescription}>
          Start or join conference calls with multiple participants
        </Text>
        
        {showCreateGroupCall && (
          <View style={styles.createGroupCallForm}>
            <Text style={styles.formLabel}>Participant IDs (comma-separated):</Text>
            <TextInput
              style={styles.input}
              value={groupCallParticipants}
              onChangeText={setGroupCallParticipants}
              placeholder="user1,user2,user3"
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={[styles.submitButton, isCreatingGroupCall && styles.disabledButton]}
              onPress={handleCreateGroupCall}
              disabled={isCreatingGroupCall}
            >
              <Text style={styles.submitButtonText}>
                {isCreatingGroupCall ? 'Creating...' : 'Create Group Call'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
        
        {groupCalls.length > 0 && (
          <View style={styles.groupCallsList}>
            <Text style={styles.listTitle}>Your Group Calls:</Text>
            {groupCalls.slice(0, 3).map((call, index) => (
              <View key={call.groupId || index} style={styles.groupCallItem}>
                <Text style={styles.groupCallName}>
                  Group Call {call.groupId?.slice(0, 8) || index + 1}
                </Text>
                <Text style={styles.groupCallParticipants}>
                  {call.participantIds?.length || 0} participants
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderAdaptiveBitrateSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Adaptive Bitrate Optimization</Text>
      
      <View style={styles.featureCard}>
        <View style={styles.featureHeader}>
          <Icon name="tune" size={24} color={colors.primary} />
          <Text style={styles.featureTitle}>Network Quality</Text>
          <TouchableOpacity
            style={styles.adaptButton}
            onPress={handleAdaptQuality}
          >
            <Text style={styles.adaptButtonText}>Adapt Now</Text>
          </TouchableOpacity>
        </View>
        
        <Text style={styles.featureDescription}>
          Automatically adjust audio quality based on network conditions
        </Text>
        
        <View style={styles.networkMetrics}>
          <Text style={styles.metricsTitle}>Network Metrics:</Text>
          <View style={styles.metricsGrid}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Quality</Text>
              {renderQualityIndicator(connectionQuality, 'Connection')}
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Audio</Text>
              {renderQualityIndicator(adaptiveQuality, 'Adaptive')}
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Bandwidth</Text>
              <Text style={styles.metricValue}>{networkMetrics.bandwidth} kbps</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Latency</Text>
              <Text style={styles.metricValue}>{networkMetrics.latency} ms</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  const renderRecordingSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Call Recording & Transcripts</Text>
      
      <View style={styles.featureCard}>
        <View style={styles.featureHeader}>
          <Icon name="fiber-manual-record" size={24} color={colors.primary} />
          <Text style={styles.featureTitle}>Recording Control</Text>
          <Switch
            value={recordingActive}
            onValueChange={recordingActive ? handleStopRecording : handleStartRecording}
            disabled={isStartingRecording}
          />
        </View>
        
        <Text style={styles.featureDescription}>
          Record calls and generate automatic transcripts
        </Text>
        
        <View style={styles.recordingControls}>
          <TouchableOpacity
            style={styles.optionButton}
            onPress={() => setRecordingOptions(prev => ({ ...prev, format: 'aac' }))}
          >
            <Text style={[
              styles.optionButtonText,
              recordingOptions.format === 'aac' && styles.optionButtonTextActive
            ]}>
              AAC
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.optionButton}
            onPress={() => setRecordingOptions(prev => ({ ...prev, quality: 'high' }))}
          >
            <Text style={[
              styles.optionButtonText,
              recordingOptions.quality === 'high' && styles.optionButtonTextActive
            ]}>
              High Quality
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.optionButton}
            onPress={() => setRecordingOptions(prev => ({ ...prev, transcription: !prev.transcription }))}
          >
            <Text style={[
              styles.optionButtonText,
              recordingOptions.transcription && styles.optionButtonTextActive
            ]}>
              Auto Transcript
            </Text>
          </TouchableOpacity>
        </View>
        
        {recordings.length > 0 && (
          <View style={styles.recordingsList}>
            <Text style={styles.listTitle}>Recent Recordings:</Text>
            {recordings.slice(0, 3).map((recording, index) => (
              <View key={recording.recordingId || index} style={styles.recordingItem}>
                <View style={styles.recordingInfo}>
                  <Text style={styles.recordingName}>
                    Recording {recording.recordingId?.slice(0, 8) || index + 1}
                  </Text>
                  <Text style={styles.recordingDuration}>
                    {Math.floor((recording.duration || 0) / 60000)} minutes
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteRecording(recording.recordingId)}
                >
                  <Icon name="delete" size={20} color={colors.error} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>Advanced Features</Text>
          <Text style={styles.subtitle}>
            Enhanced networking capabilities for optimal communication
          </Text>
        </View>

        {isInitializing && (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Initializing advanced features...</Text>
          </View>
        )}

        {!isInitializing && (
          <>
            {renderMultiHopSection()}
            {renderGroupCallsSection()}
            {renderAdaptiveBitrateSection()}
            {renderRecordingSection()}
          </>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Phase 3 Advanced Features • OfflineNet v2.0
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 20,
    backgroundColor: colors.primary,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.white,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.white,
    opacity: 0.9,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  section: {
    margin: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 12,
  },
  featureCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  featureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 12,
  },
  featureDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
    lineHeight: 20,
  },
  createButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  createButtonText: {
    color: colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  adaptButton: {
    backgroundColor: colors.success,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  adaptButtonText: {
    color: colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  disabledButton: {
    backgroundColor: colors.disabled,
  },
  createGroupCallForm: {
    marginTop: 16,
    padding: 12,
    backgroundColor: colors.background,
    borderRadius: 8,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: colors.white,
    marginBottom: 12,
  },
  submitButton: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: colors.white,
    fontWeight: '600',
    fontSize: 16,
  },
  qualityIndicator: {
    alignItems: 'center',
  },
  qualityText: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  qualityLabel: {
    fontSize: 10,
    color: colors.textSecondary,
  },
  networkMetrics: {
    marginTop: 12,
  },
  metricsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  metricItem: {
    width: '48%',
    padding: 8,
    backgroundColor: colors.background,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  metricLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  recordingControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
    marginBottom: 16,
  },
  optionButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: colors.background,
  },
  optionButtonText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  optionButtonTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  groupCallsList: {
    marginTop: 12,
  },
  groupCallItem: {
    padding: 12,
    backgroundColor: colors.background,
    borderRadius: 8,
    marginBottom: 8,
  },
  groupCallName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  groupCallParticipants: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  recordingsList: {
    marginTop: 12,
  },
  recordingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.background,
    borderRadius: 8,
    marginBottom: 8,
  },
  recordingInfo: {
    flex: 1,
  },
  recordingName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  recordingDuration: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  deleteButton: {
    padding: 8,
  },
  routesInfo: {
    marginTop: 8,
    padding: 8,
    backgroundColor: colors.success,
    borderRadius: 6,
  },
  routesText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});

export default AdvancedFeaturesScreen;
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  StyleSheet,
  StatusBar,
  ScrollView,
  Switch
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  Phone, 
  PhoneCall, 
  Radio, 
  Users, 
  AlertTriangle,
  Volume2,
  VolumeX,
  Settings,
  Heart,
  Shield,
  MapPin
} from 'react-native-vector-icons';
import LinearGradient from 'react-native-linear-gradient';

// Import emergency calling actions and selectors
import {
  activateSOS,
  deactivateSOS,
  startEmergencyBroadcast,
  stopEmergencyBroadcast,
  startBroadcast,
  stopBroadcast,
  callEmergencyContacts,
  enterEmergencyMode,
  exitEmergencyMode,
  setEmergencyContacts
} from '../store/slices/voiceCallSlice';

import {
  selectSOSActive,
  selectEmergencyMode,
  selectEmergencyBroadcastActive,
  selectBroadcastActive,
  selectEmergencyContacts,
  selectIsActivatingSOS,
  selectIsStartingEmergencyBroadcast,
  selectIsStartingBroadcast,
  selectIsCallingEmergencyContacts,
  selectBroadcastListenersCount,
  selectEmergencyStatus,
  selectVoiceCallError
} from '../store/slices/voiceCallSlice';

const EmergencyScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  
  // Emergency state selectors
  const sosActive = useSelector(selectSOSActive);
  const emergencyMode = useSelector(selectEmergencyMode);
  const emergencyBroadcastActive = useSelector(selectEmergencyBroadcastActive);
  const broadcastActive = useSelector(selectBroadcastActive);
  const emergencyContacts = useSelector(selectEmergencyContacts);
  const isActivatingSOS = useSelector(selectIsActivatingSOS);
  const isStartingEmergencyBroadcast = useSelector(selectIsStartingEmergencyBroadcast);
  const isStartingBroadcast = useSelector(selectIsStartingBroadcast);
  const isCallingEmergencyContacts = useSelector(selectIsCallingEmergencyContacts);
  const broadcastListenersCount = useSelector(selectBroadcastListenersCount);
  const emergencyStatus = useSelector(selectEmergencyStatus);
  const error = useSelector(selectVoiceCallError);
  
  // Local state
  const [selectedEmergencyType, setSelectedEmergencyType] = useState('SOS');
  const [autoCallContacts, setAutoCallContacts] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Handle SOS activation/deactivation
  const handleSOS = async () => {
    if (sosActive) {
      Alert.alert(
        'Deactivate SOS',
        'Are you sure you want to deactivate the emergency SOS signal?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Deactivate',
            style: 'destructive',
            onPress: () => dispatch(deactivateSOS())
          }
        ]
      );
    } else {
      Alert.alert(
        'Activate SOS',
        'This will send an emergency signal to all connected devices. Are you sure?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Activate Emergency SOS',
            style: 'destructive',
            onPress: () => {
              dispatch(activateSOS());
              if (autoCallContacts && emergencyContacts.length > 0) {
                setTimeout(() => {
                  dispatch(callEmergencyContacts({ emergencyType: 'SOS' }));
                }, 2000);
              }
            }
          }
        ]
      );
    }
  };

  // Handle emergency broadcast
  const handleEmergencyBroadcast = async () => {
    if (emergencyBroadcastActive) {
      dispatch(stopEmergencyBroadcast());
    } else {
      dispatch(startEmergencyBroadcast());
    }
  };

  // Handle regular broadcast
  const handleBroadcast = async () => {
    if (broadcastActive) {
      dispatch(stopBroadcast());
    } else {
      // Get all connected peers for broadcast
      const listeners = []; // This would come from your mesh network service
      dispatch(startBroadcast({ listeners }));
    }
  };

  // Handle emergency contacts call
  const handleCallEmergencyContacts = async () => {
    if (emergencyContacts.length === 0) {
      Alert.alert(
        'No Emergency Contacts',
        'Please configure emergency contacts first.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Configure Contacts',
            onPress: () => navigation.navigate('EmergencyContacts')
          }
        ]
      );
      return;
    }

    Alert.alert(
      'Call Emergency Contacts',
      `Call all ${emergencyContacts.length} emergency contacts?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call All',
          onPress: () => dispatch(callEmergencyContacts({ emergencyType: selectedEmergencyType }))
        }
      ]
    );
  };

  // Render SOS button
  const renderSOSButton = () => (
    <TouchableOpacity
      style={[
        styles.sosButton,
        sosActive && styles.sosButtonActive
      ]}
      onPress={handleSOS}
      disabled={isActivatingSOS}
    >
      <LinearGradient
        colors={sosActive ? ['#ff4444', '#cc0000'] : ['#ff6b6b', '#ee5a52']}
        style={styles.sosGradient}
      >
        <AlertTriangle 
          name="alert-triangle" 
          size={60} 
          color="white" 
          style={sosActive && styles.pulsing}
        />
        <Text style={styles.sosText}>
          {sosActive ? 'DEACTIVATE SOS' : 'EMERGENCY SOS'}
        </Text>
        {isActivatingSOS && (
          <Text style={styles.statusText}>Activating...</Text>
        )}
        {sosActive && (
          <Text style={styles.statusText}>SOS ACTIVE</Text>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );

  // Render emergency broadcast button
  const renderEmergencyBroadcast = () => (
    <TouchableOpacity
      style={[
        styles.broadcastButton,
        emergencyBroadcastActive && styles.broadcastButtonActive
      ]}
      onPress={handleEmergencyBroadcast}
      disabled={isStartingEmergencyBroadcast}
    >
      <View style={[
        styles.broadcastIcon,
        emergencyBroadcastActive && styles.broadcastIconActive
      ]}>
        <Radio 
          name="radio" 
          size={40} 
          color={emergencyBroadcastActive ? "white" : "#ff6b6b"} 
        />
      </View>
      <Text style={[
        styles.buttonText,
        emergencyBroadcastActive && styles.buttonTextActive
      ]}>
        {emergencyBroadcastActive ? 'Stop Emergency Broadcast' : 'Emergency Broadcast'}
      </Text>
      {emergencyBroadcastActive && (
        <Text style={styles.statusText}>
          Broadcasting to all devices
        </Text>
      )}
    </TouchableOpacity>
  );

  // Render regular broadcast button
  const renderBroadcast = () => (
    <TouchableOpacity
      style={[
        styles.broadcastButton,
        broadcastActive && styles.broadcastButtonActive
      ]}
      onPress={handleBroadcast}
      disabled={isStartingBroadcast}
    >
      <View style={[
        styles.broadcastIcon,
        broadcastActive && styles.broadcastIconActive
      ]}>
        <Users 
          name="users" 
          size={40} 
          color={broadcastActive ? "white" : "#4ecdc4"} 
        />
      </View>
      <Text style={[
        styles.buttonText,
        broadcastActive && styles.buttonTextActive
      ]}>
        {broadcastActive ? 'Stop Broadcast' : 'Voice Broadcast'}
      </Text>
      {broadcastActive && (
        <Text style={styles.statusText}>
          {broadcastListenersCount} listeners
        </Text>
      )}
    </TouchableOpacity>
  );

  // Render emergency contacts section
  const renderEmergencyContacts = () => (
    <TouchableOpacity
      style={styles.contactsButton}
      onPress={handleCallEmergencyContacts}
      disabled={isCallingEmergencyContacts}
    >
      <View style={styles.contactsIcon}>
        <PhoneCall 
          name="phone-call" 
          size={40} 
          color="#f39c12" 
        />
      </View>
      <Text style={styles.buttonText}>
        Call Emergency Contacts ({emergencyContacts.length})
      </Text>
      {isCallingEmergencyContacts && (
        <Text style={styles.statusText}>Calling...</Text>
      )}
    </TouchableOpacity>
  );

  // Render emergency mode toggle
  const renderEmergencyModeToggle = () => (
    <View style={styles.toggleContainer}>
      <View style={styles.toggleInfo}>
        <Shield name="shield" size={20} color="#3498db" />
        <Text style={styles.toggleText}>Emergency Mode</Text>
      </View>
      <Switch
        value={emergencyMode}
        onValueChange={(value) => 
          value ? dispatch(enterEmergencyMode()) : dispatch(exitEmergencyMode())
        }
        trackColor={{ false: '#767577', true: '#4ecdc4' }}
        thumbColor={emergencyMode ? '#ffffff' : '#f4f3f4'}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar 
        backgroundColor={sosActive ? '#cc0000' : '#2c3e50'} 
        barStyle={sosActive ? 'light-content' : 'dark-content'}
      />
      
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Emergency Calling</Text>
          <Text style={styles.headerSubtitle}>
            Critical communication features
          </Text>
        </View>

        {/* Emergency Status */}
        {sosActive && (
          <View style={styles.emergencyStatus}>
            <View style={styles.statusIndicator}>
              <AlertTriangle name="alert-triangle" size={24} color="white" />
              <Text style={styles.emergencyText}>
                EMERGENCY SOS ACTIVE
              </Text>
            </View>
          </View>
        )}

        {/* Main SOS Button */}
        {renderSOSButton()}

        {/* Emergency Controls */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Emergency Controls</Text>
          
          {renderEmergencyBroadcast()}
          {renderEmergencyContacts()}
          {renderBroadcast()}
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          
          {renderEmergencyModeToggle()}

          <View style={styles.toggleContainer}>
            <View style={styles.toggleInfo}>
              <Volume2 name="volume-2" size={20} color="#27ae60" />
              <Text style={styles.toggleText}>Sound Alerts</Text>
            </View>
            <Switch
              value={soundEnabled}
              onValueChange={setSoundEnabled}
              trackColor={{ false: '#767577', true: '#27ae60' }}
              thumbColor={soundEnabled ? '#ffffff' : '#f4f3f4'}
            />
          </View>

          <View style={styles.toggleContainer}>
            <View style={styles.toggleInfo}>
              <PhoneCall name="phone-call" size={20} color="#f39c12" />
              <Text style={styles.toggleText}>Auto-call Emergency Contacts</Text>
            </View>
            <Switch
              value={autoCallContacts}
              onValueChange={setAutoCallContacts}
              trackColor={{ false: '#767577', true: '#f39c12' }}
              thumbColor={autoCallContacts ? '#ffffff' : '#f4f3f4'}
            />
          </View>
        </View>

        {/* Emergency Contacts Preview */}
        {emergencyContacts.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Emergency Contacts</Text>
            {emergencyContacts.slice(0, 3).map((contact, index) => (
              <View key={contact.id || index} style={styles.contactItem}>
                <Heart name="heart" size={16} color="#e74c3c" />
                <Text style={styles.contactName}>{contact.name}</Text>
                <Text style={styles.contactRelationship}>
                  ({contact.relationship})
                </Text>
              </View>
            ))}
            {emergencyContacts.length > 3 && (
              <Text style={styles.moreContacts}>
                +{emergencyContacts.length - 3} more contacts
              </Text>
            )}
          </View>
        )}

        {/* Error Display */}
        {error && (
          <View style={styles.errorContainer}>
            <AlertTriangle name="alert-triangle" size={20} color="#e74c3c" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 20,
    backgroundColor: '#2c3e50',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#ecf0f1',
  },
  emergencyStatus: {
    backgroundColor: '#e74c3c',
    padding: 15,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 10,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  sosButton: {
    margin: 20,
    borderRadius: 20,
    overflow: 'hidden',
  },
  sosButtonActive: {
    shadowColor: '#e74c3c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  sosGradient: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 10,
    textAlign: 'center',
  },
  pulsing: {
    // Animation would be added with Animated API
  },
  statusText: {
    color: 'white',
    fontSize: 14,
    marginTop: 5,
    opacity: 0.9,
  },
  section: {
    margin: 20,
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15,
  },
  broadcastButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  broadcastButtonActive: {
    backgroundColor: '#ff6b6b',
    borderColor: '#ff6b6b',
  },
  broadcastIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  broadcastIconActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  contactsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff3cd',
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#ffeaa7',
  },
  contactsIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    flex: 1,
  },
  buttonTextActive: {
    color: 'white',
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  toggleText: {
    fontSize: 16,
    color: '#2c3e50',
    marginLeft: 10,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  contactName: {
    fontSize: 16,
    color: '#2c3e50',
    marginLeft: 10,
    fontWeight: '500',
  },
  contactRelationship: {
    fontSize: 14,
    color: '#7f8c8d',
    marginLeft: 5,
  },
  moreContacts: {
    fontSize: 14,
    color: '#7f8c8d',
    fontStyle: 'italic',
    marginTop: 5,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8d7da',
    padding: 15,
    margin: 20,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#e74c3c',
  },
  errorText: {
    color: '#721c24',
    fontSize: 14,
    marginLeft: 10,
    flex: 1,
  },
});

export default EmergencyScreen;
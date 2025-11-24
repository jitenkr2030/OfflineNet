import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { Provider } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { store } from './src/store/store';
import { colors } from './src/constants/colors';
import { setupMatplotlibForPlotting } from './src/utils/matplotlib-setup';

// Screens
import HomeScreen from './src/screens/HomeScreen';
import ChatScreen from './src/screens/ChatScreen';
import EmergencyScreen from './src/screens/EmergencyScreen';
import EmergencyContactsScreen from './src/screens/EmergencyContactsScreen';
import MapScreen from './src/screens/MapScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import GroupChatScreen from './src/screens/GroupChatScreen';
import FileShareScreen from './src/screens/FileShareScreen';
import AnonymousModeScreen from './src/screens/AnonymousModeScreen';
import VoiceCallScreen from './src/screens/VoiceCallScreen';
import VoiceMessageScreen from './src/screens/VoiceMessageScreen';

// Phase 3: Advanced Features Screens
import AdvancedFeaturesScreen from './src/screens/AdvancedFeaturesScreen';
import NetworkTopologyScreen from './src/screens/NetworkTopologyScreen';

// Phase 4: Integration & Polish Screens
import PerformanceScreen from './src/screens/PerformanceScreen';

// Services
import MeshNetworkingService from './src/services/MeshNetworkingService';
import EncryptionService from './src/services/EncryptionService';
import NotificationService from './src/services/NotificationService';
import VoiceCallService from './src/services/VoiceCallService';

// Phase 4: Integration & Polish Services
import MedicalEmergencyService from './src/services/MedicalEmergencyService';
import SatelliteBackupService from './src/services/SatelliteBackupService';
import PerformanceOptimizationService from './src/services/PerformanceOptimizationService';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Initialize services
const meshService = new MeshNetworkingService();
const encryptionService = new EncryptionService();
const notificationService = new NotificationService();
const voiceCallService = VoiceCallService;

// Phase 4: Integration & Polish Services
const medicalEmergencyService = new MedicalEmergencyService();
const satelliteBackupService = new SatelliteBackupService();
const performanceOptimizationService = new PerformanceOptimizationService();

function ChatStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen 
        name="Home" 
        component={HomeScreen} 
        options={{ title: 'OfflineNet' }}
      />
      <Stack.Screen 
        name="Chat" 
        component={ChatScreen} 
        options={{ title: 'Private Chat' }}
      />
      <Stack.Screen 
        name="GroupChat" 
        component={GroupChatScreen} 
        options={{ title: 'Group Chat' }}
      />
      <Stack.Screen 
        name="FileShare" 
        component={FileShareScreen} 
        options={{ title: 'File Sharing' }}
      />
      <Stack.Screen 
        name="EmergencyContacts" 
        component={EmergencyContactsScreen} 
        options={{ title: 'Emergency Contacts' }}
      />
      <Stack.Screen 
        name="AdvancedFeatures" 
        component={AdvancedFeaturesScreen} 
        options={{ title: 'Advanced Features' }}
      />
      <Stack.Screen 
        name="NetworkTopology" 
        component={NetworkTopologyScreen} 
        options={{ title: 'Network Topology' }}
      />
      <Stack.Screen 
        name="Performance" 
        component={PerformanceScreen} 
        options={{ title: 'Performance' }}
      />
    </Stack.Navigator>
  );
}

function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'ChatNav') {
            iconName = focused ? 'chat' : 'chat-bubble-outline';
          } else if (route.name === 'Emergency') {
            iconName = focused ? 'warning' : 'warning-amber';
          } else if (route.name === 'Network') {
            iconName = focused ? 'network-check' : 'network-wifi';
          } else if (route.name === 'Advanced') {
            iconName = focused ? 'tune' : 'tune-vertical';
          } else if (route.name === 'Performance') {
            iconName = focused ? 'speed' : 'speed';
          } else if (route.name === 'Settings') {
            iconName = focused ? 'settings' : 'settings-applications';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="ChatNav" 
        component={ChatStackNavigator} 
        options={{ tabBarLabel: 'Chats' }}
      />
      <Tab.Screen 
        name="Emergency" 
        component={EmergencyScreen} 
        options={{ tabBarLabel: 'Emergency' }}
      />
      <Tab.Screen 
        name="Network" 
        component={NetworkTopologyScreen} 
        options={{ tabBarLabel: 'Network' }}
      />
      <Tab.Screen 
        name="Advanced" 
        component={AdvancedFeaturesScreen} 
        options={{ tabBarLabel: 'Advanced' }}
      />
      <Tab.Screen 
        name="Performance" 
        component={PerformanceScreen} 
        options={{ tabBarLabel: 'Performance' }}
      />
      <Tab.Screen 
        name="Settings" 
        component={SettingsScreen} 
        options={{ tabBarLabel: 'Settings' }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  useEffect(() => {
    // Initialize matplotlib setup
    setupMatplotlibForPlotting();

    // Initialize services
    const initializeApp = async () => {
      try {
        console.log('Initializing OfflineNet...');
        
        // Initialize encryption service
        await encryptionService.initialize();
        
        // Initialize mesh networking
        await meshService.initialize();
        
        // Initialize notifications
        await notificationService.initialize();
        
        // Initialize voice call service
        await voiceCallService.initializeAudioSystem();
        
        // Initialize Phase 3 advanced features
        await voiceCallService.initializeAdvancedFeatures();
        
        // Initialize Phase 4: Integration & Polish
        await medicalEmergencyService.initialize();
        await satelliteBackupService.initialize();
        await performanceOptimizationService.initialize();
        
        console.log('OfflineNet initialized successfully');
      } catch (error) {
        console.error('Failed to initialize OfflineNet:', error);
      }
    };

    initializeApp();

    // Cleanup function
    return () => {
      meshService.cleanup();
      notificationService.cleanup();
      
      // Phase 4: Integration & Polish cleanup
      medicalEmergencyService.cleanup();
      satelliteBackupService.cleanup();
      performanceOptimizationService.cleanup();
    };
  }, []);

  return (
    <Provider store={store}>
      <NavigationContainer>
        <StatusBar 
          barStyle="light-content" 
          backgroundColor={colors.primary} 
        />
        
        {/* Main app navigation */}
        <MainTabNavigator />
        
        {/* Voice call overlay screens */}
        <VoiceCallScreen />
        <VoiceMessageScreen />
      </NavigationContainer>
    </Provider>
  );
}
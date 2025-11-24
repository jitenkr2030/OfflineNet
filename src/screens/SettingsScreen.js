import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  StatusBar,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { colors, spacing, shadows } from '../constants/colors';
import { 
  updateUserSettings,
  resetSettings,
} from '../store/slices/settingsSlice';
import { logout } from '../store/slices/userSlice';
import { initializeMesh } from '../store/slices/meshSlice';

const SettingsScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { settings } = useSelector((state) => state.settings);
  const { currentUser } = useSelector((state) => state.user);

  const [tempSettings, setTempSettings] = useState(settings);

  useEffect(() => {
    setTempSettings(settings);
  }, [settings]);

  const handleSettingChange = (category, key, value) => {
    dispatch(updateUserSettings({ [category]: { [key]: value } }));
  };

  const handleResetSettings = () => {
    Alert.alert(
      'Reset Settings',
      'Are you sure you want to reset all settings to default?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => dispatch(resetSettings()),
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout? All local data will be cleared.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => dispatch(logout()),
        },
      ]
    );
  };

  const renderSettingSection = (title, children) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );

  const renderSettingItem = (title, subtitle, value, onChange, type = 'switch') => (
    <View style={styles.settingItem}>
      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      
      {type === 'switch' && (
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: colors.border, true: colors.primaryLight }}
          thumbColor={value ? colors.primary : colors.textLight}
        />
      )}
      
      {type === 'navigation' && (
        <Icon name="chevron-right" size={24} color={colors.textLight} />
      )}
    </View>
  );

  const renderUserProfile = () => (
    <View style={styles.profileContainer}>
      <View style={styles.profileAvatar}>
        <Text style={styles.profileAvatarText}>
          {currentUser?.username?.charAt(0).toUpperCase() || 'U'}
        </Text>
      </View>
      <View style={styles.profileInfo}>
        <Text style={styles.profileName}>
          {currentUser?.username || 'User'}
        </Text>
        <Text style={styles.profileId}>
          ID: {currentUser?.id?.slice(-8) || 'N/A'}
        </Text>
      </View>
    </View>
  );

  const renderPrivacySettings = () => (
    renderSettingSection('Privacy & Security', (
      <>
        {renderSettingItem(
          'Anonymous Mode',
          'Hide identity in conversations',
          settings.privacy.anonymousMode,
          (value) => handleSettingChange('privacy', 'anonymousMode', value)
        )}
        {renderSettingItem(
          'Show Online Status',
          'Let others see when you\'re online',
          settings.privacy.showOnlineStatus,
          (value) => handleSettingChange('privacy', 'showOnlineStatus', value)
        )}
        {renderSettingItem(
          'Show Read Receipts',
          'Let others see when you\'ve read their messages',
          settings.privacy.showReadReceipts,
          (value) => handleSettingChange('privacy', 'showReadReceipts', value)
        )}
        {renderSettingItem(
          'Encrypt Local Data',
          'Encrypt messages stored on device',
          settings.privacy.encryptLocalData,
          (value) => handleSettingChange('privacy', 'encryptLocalData', value)
        )}
      </>
    ))
  );

  const renderNetworkSettings = () => (
    renderSettingSection('Network & Mesh', (
      <>
        {renderSettingItem(
          'Auto Discovery',
          'Automatically find nearby devices',
          settings.network.autoDiscovery,
          (value) => handleSettingChange('network', 'autoDiscovery', value)
        )}
        {renderSettingItem(
          'Prefer WiFi Direct',
          'Use WiFi Direct over Bluetooth when available',
          settings.network.preferWiFiDirect,
          (value) => handleSettingChange('network', 'preferWiFiDirect', value)
        )}
        {renderSettingItem(
          'Battery Optimization',
          'Reduce network activity to save battery',
          settings.network.batteryOptimization,
          (value) => handleSettingChange('network', 'batteryOptimization', value)
        )}
        {renderSettingItem(
          'Background Sync',
          'Continue syncing when app is minimized',
          settings.network.backgroundSync,
          (value) => handleSettingChange('network', 'backgroundSync', value)
        )}
      </>
    ))
  );

  const renderNotificationSettings = () => (
    renderSettingSection('Notifications', (
      <>
        {renderSettingItem(
          'Enable Notifications',
          'Show alerts for new messages',
          settings.notifications.enabled,
          (value) => handleSettingChange('notifications', 'enabled', value)
        )}
        {renderSettingItem(
          'Emergency Alerts',
          'Always show emergency notifications',
          settings.notifications.emergencyAlerts,
          (value) => handleSettingChange('notifications', 'emergencyAlerts', value)
        )}
        {renderSettingItem(
          'Sound',
          'Play notification sounds',
          settings.notifications.sound,
          (value) => handleSettingChange('notifications', 'sound', value)
        )}
        {renderSettingItem(
          'Vibration',
          'Vibrate for notifications',
          settings.notifications.vibration,
          (value) => handleSettingChange('notifications', 'vibration', value)
        )}
      </>
    ))
  );

  const renderLocationSettings = () => (
    renderSettingSection('Location', (
      <>
        {renderSettingItem(
          'Enable Location',
          'Share location with emergency contacts',
          settings.location.enabled,
          (value) => handleSettingChange('location', 'enabled', value)
        )}
        {renderSettingItem(
          'Share with Contacts',
          'Share location with emergency contacts',
          settings.location.shareWithContacts,
          (value) => handleSettingChange('location', 'shareWithContacts', value)
        )}
        {renderSettingItem(
          'Share with Emergency',
          'Always share location during emergencies',
          settings.location.shareWithEmergency,
          (value) => handleSettingChange('location', 'shareWithEmergency', value)
        )}
        {renderSettingItem(
          'Background Updates',
          'Update location in background',
          settings.location.backgroundUpdates,
          (value) => handleSettingChange('location', 'backgroundUpdates', value)
        )}
      </>
    ))
  );

  const renderEmergencySettings = () => (
    renderSettingSection('Emergency', (
      <>
        {renderSettingItem(
          'Auto SOS',
          'Automatically send SOS on emergency button',
          settings.emergency.autoSOS,
          (value) => handleSettingChange('emergency', 'autoSOS', value)
        )}
        {renderSettingItem(
          'Emergency Message',
          'Default message for SOS alerts',
          null,
          () => {},
          'navigation'
        )}
        {renderSettingItem(
          'Emergency Contacts',
          'Manage emergency contact list',
          null,
          () => navigation.navigate('EmergencyContacts'),
          'navigation'
        )}
        {renderSettingItem(
          'Broadcast Range',
          'How far SOS messages travel (meters)',
          null,
          () => {},
          'navigation'
        )}
      </>
    ))
  );

  const renderActionButtons = () => (
    <View style={styles.actionsContainer}>
      <TouchableOpacity
        style={styles.actionButton}
        onPress={() => dispatch(initializeMesh())}
      >
        <Icon name="wifi" size={20} color={colors.primary} />
        <Text style={styles.actionButtonText}>Reconnect Network</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.actionButton} onPress={handleResetSettings}>
        <Icon name="refresh" size={20} color={colors.warning} />
        <Text style={[styles.actionButtonText, { color: colors.warning }]}>
          Reset Settings
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.actionButton} onPress={handleLogout}>
        <Icon name="logout" size={20} color={colors.error} />
        <Text style={[styles.actionButtonText, { color: colors.error }]}>
          Logout
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderAppInfo = () => (
    <View style={styles.appInfo}>
      <Text style={styles.appName}>OfflineNet</Text>
      <Text style={styles.appVersion}>Version 1.0.0</Text>
      <Text style={styles.appDescription}>
        Peer-to-peer mesh networking communication app
      </Text>
      <Text style={styles.appCopyright}>
        © 2025 MiniMax Agent. All rights reserved.
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar 
        barStyle="dark-content" 
        backgroundColor={colors.background} 
      />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="close" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* User Profile */}
        {renderUserProfile()}

        {/* Settings Sections */}
        {renderPrivacySettings()}
        {renderNetworkSettings()}
        {renderNotificationSettings()}
        {renderLocationSettings()}
        {renderEmergencySettings()}

        {/* Action Buttons */}
        {renderActionButtons()}

        {/* App Info */}
        {renderAppInfo()}

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
  },
  backButton: {
    padding: spacing.sm,
    borderRadius: borderRadius.md,
  },
  scrollView: {
    flex: 1,
  },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.backgroundCard,
    margin: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.small,
  },
  profileAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  profileAvatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textInverse,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  profileId: {
    fontSize: 14,
    color: colors.textSecondary,
    fontFamily: 'monospace',
  },
  section: {
    margin: spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.md,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundCard,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: borderRadius.lg,
    ...shadows.small,
  },
  settingContent: {
    flex: 1,
    marginRight: spacing.md,
  },
  settingTitle: {
    fontSize: 16,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  settingSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  actionsContainer: {
    margin: spacing.md,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundCard,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: borderRadius.lg,
    ...shadows.small,
  },
  actionButtonText: {
    marginLeft: spacing.md,
    fontSize: 16,
    color: colors.primary,
    fontWeight: '500',
  },
  appInfo: {
    alignItems: 'center',
    padding: spacing.xl,
    margin: spacing.md,
  },
  appName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  appVersion: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  appDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 20,
  },
  appCopyright: {
    fontSize: 12,
    color: colors.textLight,
    textAlign: 'center',
  },
  bottomSpacing: {
    height: spacing.xl,
  },
});

export default SettingsScreen;
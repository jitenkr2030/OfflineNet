import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  StatusBar,
} from 'react-native';
import { useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { colors, spacing, shadows } from '../constants/colors';

const MapScreen = ({ navigation }) => {
  const { 
    discoveredDevices, 
    connections, 
    networkStats 
  } = useSelector((state) => state.mesh);

  const renderNetworkStats = () => (
    <View style={styles.statsContainer}>
      <Text style={styles.statsTitle}>Network Statistics</Text>
      
      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {discoveredDevices.length}
          </Text>
          <Text style={styles.statLabel}>Discovered</Text>
        </View>
        
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {connections.length}
          </Text>
          <Text style={styles.statLabel}>Connected</Text>
        </View>
        
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {Math.round(networkStats.batteryLevel || 100)}%
          </Text>
          <Text style={styles.statLabel}>Battery</Text>
        </View>
        
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {Math.round(networkStats.networkRange || 0)}m
          </Text>
          <Text style={styles.statLabel}>Range</Text>
        </View>
      </View>
    </View>
  );

  const renderDeviceList = () => (
    <View style={styles.devicesContainer}>
      <Text style={styles.sectionTitle}>Nearby Devices</Text>
      
      {discoveredDevices.length === 0 ? (
        <View style={styles.emptyState}>
          <Icon name="devices" size={48} color={colors.textLight} />
          <Text style={styles.emptyText}>No devices discovered</Text>
        </View>
      ) : (
        <FlatList
          data={discoveredDevices}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.deviceItem}>
              <View style={[
                styles.deviceStatus,
                { backgroundColor: item.connected ? colors.success : colors.warning }
              ]} />
              
              <View style={styles.deviceInfo}>
                <Text style={styles.deviceName}>{item.name}</Text>
                <Text style={styles.deviceDetails}>
                  ID: {item.id.slice(-8)} • Battery: {item.batteryLevel}%
                </Text>
              </View>
              
              <Icon 
                name="chevron-right" 
                size={20} 
                color={colors.textLight} 
              />
            </View>
          )}
        />
      )}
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
        <Text style={styles.headerTitle}>Network Map</Text>
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => navigation.navigate('Settings')}
        >
          <Icon name="settings" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView}>
        {renderNetworkStats()}
        {renderDeviceList()}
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
  settingsButton: {
    padding: spacing.sm,
  },
  scrollView: {
    flex: 1,
  },
  statsContainer: {
    margin: spacing.md,
    backgroundColor: colors.backgroundCard,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.small,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    width: '48%',
    marginBottom: spacing.md,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  devicesContainer: {
    margin: spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.textSecondary,
  },
  deviceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundCard,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: borderRadius.lg,
    ...shadows.small,
  },
  deviceStatus: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.md,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  deviceDetails: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});

export default MapScreen;
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { search } from 'react-native-svg-maps';

import { colors, spacing, shadows } from '../constants/colors';
import { loadConversations } from '../store/slices/messagesSlice';
import { scanForDevices } from '../store/slices/meshSlice';
import { initializeUser } from '../store/slices/userSlice';
import { 
  initiateVoiceCall, 
  setVoiceMessageScreenVisible 
} from '../store/slices/voiceCallSlice';

const HomeScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { conversations, isLoading } = useSelector((state) => state.messages);
  const { 
    discoveredDevices, 
    connections, 
    networkStats, 
    isScanning 
  } = useSelector((state) => state.mesh);
  const { currentUser } = useSelector((state) => state.user);

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    // Initialize user if not already done
    if (!currentUser) {
      dispatch(initializeUser());
    }

    // Load conversations
    loadInitialData();
  }, [dispatch]);

  const loadInitialData = async () => {
    try {
      await dispatch(loadConversations());
      await dispatch(scanForDevices());
    } catch (error) {
      console.error('Failed to load initial data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadInitialData();
    } catch (error) {
      console.error('Refresh failed:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleConversationPress = (conversation) => {
    navigation.navigate('Chat', {
      contactId: conversation.contact_id,
      contactName: conversation.contact_name,
    });
  };

  const handleNewChat = () => {
    navigation.navigate('Chat', { isNewChat: true });
  };

  const handleVoiceCall = async (conversation) => {
    try {
      await dispatch(initiateVoiceCall({ 
        targetUserId: conversation.contact_id, 
        callType: 'voice' 
      })).unwrap();
    } catch (error) {
      Alert.alert('Call Error', error);
    }
  };

  const handleEmergencyCall = async (conversation) => {
    try {
      await dispatch(initiateVoiceCall({ 
        targetUserId: conversation.contact_id, 
        callType: 'emergency' 
      })).unwrap();
    } catch (error) {
      Alert.alert('Emergency Call Error', error);
    }
  };

  const handleVoiceMessage = () => {
    dispatch(setVoiceMessageScreenVisible(true));
  };

  const renderConversationItem = ({ item }) => (
    <TouchableOpacity
      style={styles.conversationItem}
      onPress={() => handleConversationPress(item)}
    >
      <View style={styles.avatarContainer}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.contact_name.charAt(0).toUpperCase()}
          </Text>
        </View>
        {item.is_online && (
          <View style={styles.onlineIndicator} />
        )}
      </View>

      <View style={styles.conversationContent}>
        <View style={styles.conversationHeader}>
          <Text style={styles.contactName}>{item.contact_name}</Text>
          <Text style={styles.timestamp}>
            {formatTime(item.last_message_time)}
          </Text>
        </View>

        <View style={styles.messagePreview}>
          <Text style={styles.lastMessage} numberOfLines={1}>
            {item.message_type === 'file' ? '📎 File: ' : ''}
            {item.last_message}
          </Text>
          {item.unread_count > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadCount}>
                {item.unread_count > 99 ? '99+' : item.unread_count}
              </Text>
            </View>
          )}
        </View>
        
        {/* Call buttons */}
        <View style={styles.callButtons}>
          <TouchableOpacity
            style={styles.callButton}
            onPress={() => handleVoiceCall(item)}
          >
            <Icon name="call" size={16} color="#4CAF50" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.emergencyCallButton}
            onPress={() => handleEmergencyCall(item)}
          >
            <Icon name="warning" size={16} color="#F44336" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderNetworkStatus = () => {
    const { isConnected, activeConnections } = networkStats;
    
    return (
      <View style={styles.networkStatus}>
        <View style={styles.networkIndicator}>
          <Icon
            name={isConnected ? 'wifi' : 'wifi-off'}
            size={20}
            color={isConnected ? colors.success : colors.error}
          />
          <Text style={styles.networkText}>
            {isConnected ? `${activeConnections} connected` : 'Offline'}
          </Text>
        </View>
        
        {isScanning && (
          <View style={styles.scanningIndicator}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.scanningText}>Scanning...</Text>
          </View>
        )}
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon name="chat-bubble-outline" size={64} color={colors.textLight} />
      <Text style={styles.emptyTitle}>No Conversations</Text>
      <Text style={styles.emptySubtitle}>
        Start chatting with nearby users
      </Text>
      <TouchableOpacity style={styles.startChatButton} onPress={handleNewChat}>
        <Text style={styles.startChatButtonText}>Start New Chat</Text>
      </TouchableOpacity>
    </View>
  );

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else if (diffInHours < 24 * 7) {
      return date.toLocaleDateString([], { weekday: 'short' });
    } else {
      return date.toLocaleDateString([], { 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar 
        barStyle="light-content" 
        backgroundColor={colors.primary} 
      />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>OfflineNet</Text>
          <Text style={styles.headerSubtitle}>
            {discoveredDevices.length} devices nearby
          </Text>
        </View>
        
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => navigation.navigate('Settings')}
        >
          <Icon name="settings" size={24} color={colors.textInverse} />
        </TouchableOpacity>
      </View>

      {/* Network Status */}
      {renderNetworkStatus()}

      {/* Conversations List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading conversations...</Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          renderItem={renderConversationItem}
          keyExtractor={(item) => item.contact_id}
          style={styles.conversationsList}
          contentContainerStyle={[
            styles.conversationsContainer,
            conversations.length === 0 && styles.emptyContainer,
          ]}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={handleNewChat}
        activeOpacity={0.8}
      >
        <Icon name="chat" size={24} color={colors.textInverse} />
      </TouchableOpacity>

      {/* Quick Emergency Button */}
      <TouchableOpacity
        style={styles.emergencyButton}
        onPress={() => navigation.navigate('Emergency')}
        activeOpacity={0.8}
      >
        <Icon name="warning" size={20} color={colors.textInverse} />
      </TouchableOpacity>

      {/* Voice Message Button */}
      <TouchableOpacity
        style={styles.voiceMessageButton}
        onPress={handleVoiceMessage}
        activeOpacity={0.8}
      >
        <Icon name="mic" size={20} color={colors.textInverse} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.medium,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textInverse,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.textInverse,
    opacity: 0.8,
    marginTop: 4,
  },
  headerButton: {
    padding: spacing.sm,
    borderRadius: borderRadius.md,
  },
  networkStatus: {
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  networkIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  networkText: {
    marginLeft: spacing.sm,
    fontSize: 14,
    color: colors.textSecondary,
  },
  scanningIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scanningText: {
    marginLeft: spacing.sm,
    fontSize: 12,
    color: colors.primary,
  },
  conversationsList: {
    flex: 1,
  },
  conversationsContainer: {
    padding: spacing.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  conversationItem: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundCard,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: borderRadius.lg,
    ...shadows.small,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: spacing.md,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.textInverse,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.backgroundCard,
  },
  conversationContent: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  timestamp: {
    fontSize: 12,
    color: colors.textLight,
  },
  messagePreview: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lastMessage: {
    flex: 1,
    fontSize: 14,
    color: colors.textSecondary,
  },
  unreadBadge: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    marginLeft: spacing.sm,
    minWidth: 20,
    alignItems: 'center',
  },
  unreadCount: {
    color: colors.textInverse,
    fontSize: 12,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.textSecondary,
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing.xxl,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptySubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  startChatButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.medium,
  },
  startChatButtonText: {
    color: colors.textInverse,
    fontSize: 16,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 80,
    right: spacing.md,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.large,
  },
  emergencyButton: {
    position: 'absolute',
    bottom: 80,
    right: spacing.md,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.emergency,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.medium,
  },
  callButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.sm,
  },
  callButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E8F5E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.xs,
  },
  emergencyCallButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFEBEE',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.xs,
  },
  voiceMessageButton: {
    position: 'absolute',
    bottom: 20,
    right: spacing.md,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FF9800',
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.medium,
  },
});

export default HomeScreen;
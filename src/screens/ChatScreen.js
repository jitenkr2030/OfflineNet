import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ImagePicker from 'react-native-image-picker';

import { colors, spacing, shadows } from '../constants/colors';
import { 
  loadMessages, 
  sendMessage, 
  markMessageAsRead,
  clearCurrentMessages,
} from '../store/slices/messagesSlice';

const ChatScreen = ({ route, navigation }) => {
  const { contactId, contactName, isNewChat = false } = route.params;
  
  const dispatch = useDispatch();
  const { currentMessages, typingUsers } = useSelector((state) => state.messages);
  const { currentUser } = useSelector((state) => state.user);
  
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showFilePicker, setShowFilePicker] = useState(false);
  
  const flatListRef = useRef(null);
  const messageInputRef = useRef(null);

  useEffect(() => {
    if (contactId && !isNewChat) {
      dispatch(loadMessages(contactId));
    }

    return () => {
      dispatch(clearCurrentMessages());
    };
  }, [contactId, isNewChat]);

  useEffect(() => {
    // Auto scroll to bottom when new messages arrive
    if (currentMessages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [currentMessages]);

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    try {
      await dispatch(sendMessage({
        content: message.trim(),
        recipientId: contactId,
      }));

      setMessage('');
      messageInputRef.current?.focus();
    } catch (error) {
      Alert.alert('Error', 'Failed to send message. Please try again.');
    }
  };

  const handleImagePicker = () => {
    const options = {
      title: 'Select Image',
      storageOptions: {
        skipBackup: true,
        path: 'images',
      },
    };

    ImagePicker.showImagePicker(options, (response) => {
      if (response.didCancel) {
        console.log('User cancelled image picker');
      } else if (response.error) {
        console.log('ImagePicker Error: ', response.error);
      } else {
        // Send image message
        dispatch(sendMessage({
          content: `Image: ${response.fileName}`,
          recipientId: contactId,
          messageType: 'image',
          fileUri: response.uri,
        }));
      }
    });
  };

  const handleFilePicker = () => {
    setShowFilePicker(true);
    // File picker implementation would go here
  };

  const renderMessage = ({ item, index }) => {
    const isOwn = item.sender_id === currentUser?.id;
    const showAvatar = index === 0 || 
      currentMessages[index - 1].sender_id !== item.sender_id;

    return (
      <View style={[
        styles.messageContainer,
        isOwn ? styles.ownMessage : styles.otherMessage
      ]}>
        {!isOwn && showAvatar && (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {contactName?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
        )}
        
        <View style={[
          styles.messageBubble,
          isOwn ? styles.ownBubble : styles.otherBubble
        ]}>
          <Text style={[
            styles.messageText,
            isOwn ? styles.ownMessageText : styles.otherMessageText
          ]}>
            {item.content}
          </Text>
          
          <View style={styles.messageFooter}>
            <Text style={[
              styles.messageTime,
              isOwn ? styles.ownTime : styles.otherTime
            ]}>
              {formatTime(item.created_at)}
            </Text>
            
            {isOwn && (
              <Icon
                name={getMessageStatusIcon(item.status)}
                size={12}
                color={getMessageStatusColor(item.status)}
                style={styles.statusIcon}
              />
            )}
          </View>
        </View>
      </View>
    );
  };

  const getMessageStatusIcon = (status) => {
    switch (status) {
      case 'sending':
        return 'schedule';
      case 'delivered':
        return 'done';
      case 'read':
        return 'done_all';
      case 'failed':
        return 'error';
      default:
        return 'schedule';
    }
  };

  const getMessageStatusColor = (status) => {
    switch (status) {
      case 'delivered':
      case 'read':
        return colors.success;
      case 'failed':
        return colors.error;
      default:
        return colors.textLight;
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar 
        barStyle="light-content" 
        backgroundColor={colors.primary} 
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={24} color={colors.textInverse} />
        </TouchableOpacity>
        
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>
            {contactName || 'New Chat'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {isNewChat ? 'Start a conversation' : 'Online'}
          </Text>
        </View>
        
        <TouchableOpacity style={styles.headerButton}>
          <Icon name="info" size={20} color={colors.textInverse} />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={currentMessages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        style={styles.messagesList}
        contentContainerStyle={styles.messagesContainer}
        showsVerticalScrollIndicator={false}
      />

      {/* Typing Indicator */}
      {typingUsers.includes(contactId) && (
        <View style={styles.typingContainer}>
          <Text style={styles.typingText}>
            {contactName} is typing...
          </Text>
        </View>
      )}

      {/* Message Input */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.inputContainer}>
          <TouchableOpacity
            style={styles.attachButton}
            onPress={handleImagePicker}
          >
            <Icon name="image" size={24} color={colors.primary} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.attachButton}
            onPress={handleFilePicker}
          >
            <Icon name="attach-file" size={24} color={colors.primary} />
          </TouchableOpacity>

          <TextInput
            ref={messageInputRef}
            style={styles.textInput}
            value={message}
            onChangeText={setMessage}
            placeholder="Type a message..."
            placeholderTextColor={colors.textLight}
            multiline
            maxLength={1000}
            onSubmitEditing={handleSendMessage}
          />

          <TouchableOpacity
            style={[
              styles.sendButton,
              !message.trim() && styles.sendButtonDisabled
            ]}
            onPress={handleSendMessage}
            disabled={!message.trim()}
          >
            <Icon 
              name="send" 
              size={24} 
              color={message.trim() ? colors.textInverse : colors.textLight} 
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    ...shadows.medium,
  },
  backButton: {
    padding: spacing.sm,
    borderRadius: borderRadius.md,
  },
  headerContent: {
    flex: 1,
    marginLeft: spacing.md,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.textInverse,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textInverse,
    opacity: 0.8,
  },
  headerButton: {
    padding: spacing.sm,
    borderRadius: borderRadius.md,
  },
  messagesList: {
    flex: 1,
  },
  messagesContainer: {
    padding: spacing.md,
    paddingBottom: spacing.lg,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
    alignItems: 'flex-end',
  },
  ownMessage: {
    justifyContent: 'flex-end',
  },
  otherMessage: {
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.textInverse,
  },
  messageBubble: {
    maxWidth: '75%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    ...shadows.small,
  },
  ownBubble: {
    backgroundColor: colors.primary,
  },
  otherBubble: {
    backgroundColor: colors.backgroundCard,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  ownMessageText: {
    color: colors.textInverse,
  },
  otherMessageText: {
    color: colors.text,
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  messageTime: {
    fontSize: 11,
  },
  ownTime: {
    color: colors.textInverse,
    opacity: 0.7,
  },
  otherTime: {
    color: colors.textLight,
  },
  statusIcon: {
    marginLeft: spacing.xs,
  },
  typingContainer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.backgroundSecondary,
  },
  typingText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    backgroundColor: colors.backgroundCard,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  attachButton: {
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginRight: spacing.sm,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    color: colors.text,
    maxHeight: 100,
    marginRight: spacing.sm,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.small,
  },
  sendButtonDisabled: {
    backgroundColor: colors.backgroundSecondary,
  },
});

export default ChatScreen;
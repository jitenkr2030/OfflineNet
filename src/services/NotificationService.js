import PushNotification from 'react-native-push-notification';
import PushNotificationIOS from '@react-native-community/push-notification-ios';
import { Platform } from 'react-native';

class NotificationService {
  constructor() {
    this.initialized = false;
    this.notificationQueue = [];
    this.scheduledNotifications = new Map();
    this.emergencyNotifications = new Set();
  }

  async initialize() {
    try {
      console.log('Initializing Notification Service...');

      // Configure push notifications
      await this.configurePushNotifications();

      // Set up notification handlers
      this.setupNotificationHandlers();

      // Request permissions
      await this.requestPermissions();

      this.initialized = true;
      console.log('Notification Service initialized successfully');

      return true;
    } catch (error) {
      console.error('Failed to initialize Notification Service:', error);
      throw error;
    }
  }

  async configurePushNotifications() {
    PushNotification.configure({
      // Called when token is generated
      onRegister: (token) => {
        console.log('Push notification token:', token);
      },

      // Called when a remote or local notification is opened or received
      onNotification: (notification) => {
        console.log('Notification received:', notification);
        this.handleNotification(notification);
      },

      // Android specific configuration
      senderID: '123456789012', // Replace with your sender ID for Android

      // Permissions
      permissions: {
        alert: true,
        badge: true,
        sound: true,
        provisional: Platform.OS === 'ios',
      },

      // Pop initial notification from OS
      popInitialNotification: true,

      // Request permissions on initial load
      requestPermissions: Platform.OS === 'ios',
    });
  }

  setupNotificationHandlers() {
    // Handle notification open when app is in background/closed
    if (Platform.OS === 'ios') {
      PushNotificationIOS.addEventListener('notification', this.handleIOSNotification);
    }
  }

  handleNotification(notification) {
    const { data, title, message } = notification;
    
    switch (data?.type) {
      case 'emergency':
        this.handleEmergencyNotification(notification);
        break;
      case 'new_message':
        this.handleNewMessageNotification(notification);
        break;
      case 'file_received':
        this.handleFileReceivedNotification(notification);
        break;
      case 'connection_status':
        this.handleConnectionStatusNotification(notification);
        break;
      default:
        console.log('Unknown notification type:', data?.type);
    }
  }

  handleEmergencyNotification(notification) {
    const emergencyId = notification.data?.emergencyId;
    if (emergencyId) {
      this.emergencyNotifications.add(emergencyId);
      
      // Create urgent alert with different sound and vibration
      this.showLocalNotification({
        title: '🚨 EMERGENCY ALERT',
        message: notification.message || 'Emergency SOS received nearby',
        priority: 'max',
        importance: 'high',
        vibrate: true,
        vibration: 300,
        playSound: true,
        soundName: 'emergency_alert.mp3',
        ongoing: true,
        actions: [
          {
            id: 'respond',
            title: '🆘 Respond Help',
          },
          {
            id: 'dismiss',
            title: 'Dismiss',
          },
        ],
      });
    }
  }

  handleNewMessageNotification(notification) {
    this.showLocalNotification({
      title: 'New Message',
      message: notification.message,
      priority: 'normal',
      badge: true,
      sound: 'default',
      actions: [
        {
          id: 'reply',
          title: 'Reply',
        },
        {
          id: 'view',
          title: 'View',
        },
      ],
    });
  }

  handleFileReceivedNotification(notification) {
    this.showLocalNotification({
      title: 'File Received',
      message: notification.message,
      priority: 'normal',
      sound: 'default',
      actions: [
        {
          id: 'open',
          title: 'Open',
        },
        {
          id: 'dismiss',
          title: 'Dismiss',
        },
      ],
    });
  }

  handleConnectionStatusNotification(notification) {
    const { status } = notification.data;
    let title = 'Network Status';
    let message = '';
    
    switch (status) {
      case 'connected':
        title = '✅ Network Connected';
        message = 'Connected to offline mesh network';
        break;
      case 'disconnected':
        title = '❌ Network Disconnected';
        message = 'No network connections available';
        break;
      case 'searching':
        title = '🔍 Searching Network';
        message = 'Looking for nearby devices...';
        break;
      default:
        title = 'Network Update';
        message = notification.message;
    }
    
    this.showLocalNotification({
      title,
      message,
      priority: 'low',
      silent: true,
      ongoing: status === 'searching',
    });
  }

  async requestPermissions() {
    if (Platform.OS === 'ios') {
      // iOS permissions
      PushNotificationIOS.addEventListener('localNotification', this.handleIOSNotification);
    } else {
      // Android permissions
      // Permissions are handled in the PushNotification.configure() call
    }
  }

  async showLocalNotification(options) {
    return new Promise((resolve, reject) => {
      try {
        PushNotification.localNotification({
          id: options.id || Date.now().toString(),
          title: options.title,
          message: options.message,
          playSound: options.playSound !== false,
          soundName: options.soundName || 'default',
          vibrate: options.vibrate !== false,
          vibration: options.vibration || 300,
          ongoing: options.ongoing || false,
          importance: options.importance || 'high',
          priority: options.priority || 'normal',
          visibility: 'public',
          importance: 'high',
          actions: options.actions || [],
          category: options.category,
          userInfo: options.userInfo,
          autoCancel: options.autoCancel !== false,
          largeIcon: 'ic_launcher',
          smallIcon: 'ic_notification',
          bigText: options.message,
          subText: options.subText,
          color: options.color,
          vibrate: options.vibrate !== false,
          vibration: options.vibration,
          ongoing: options.ongoing || false,
          priority: options.priority || 'high',
          visibility: 'public',
          importance: options.importance || 'high',
        });
        
        resolve();
      } catch (error) {
        console.error('Failed to show local notification:', error);
        reject(error);
      }
    });
  }

  async scheduleNotification(options) {
    const notificationId = options.id || `scheduled_${Date.now()}`;
    
    PushNotification.localNotificationSchedule({
      id: notificationId,
      title: options.title,
      message: options.message,
      date: new Date(Date.now() + (options.delay || 0)),
      playSound: options.playSound !== false,
      soundName: options.soundName || 'default',
      userInfo: options.userInfo,
      repeatType: options.repeatType, // day, week, month, time
      actions: options.actions || [],
    });
    
    this.scheduledNotifications.set(notificationId, {
      ...options,
      scheduledAt: Date.now() + (options.delay || 0),
    });
    
    return notificationId;
  }

  async scheduleEmergencyCheck() {
    // Schedule periodic emergency status checks
    await this.scheduleNotification({
      title: 'Emergency Check',
      message: 'Emergency system check - all good',
      delay: 5 * 60 * 1000, // 5 minutes
      repeatType: 'time',
      sound: false,
      priority: 'low',
    });
  }

  async showEmergencyAlert(emergencyData) {
    const notificationId = `emergency_${Date.now()}`;
    
    await this.showLocalNotification({
      id: notificationId,
      title: '🚨 EMERGENCY SOS',
      message: `${emergencyData.senderName}: ${emergencyData.message}`,
      priority: 'max',
      importance: 'max',
      vibrate: true,
      vibration: [200, 100, 200, 100, 200],
      playSound: true,
      soundName: 'emergency_alert.mp3',
      ongoing: true,
      largeIcon: 'ic_emergency',
      bigText: `Emergency from: ${emergencyData.senderName}\nMessage: ${emergencyData.message}\nLocation: ${emergencyData.location?.latitude}, ${emergencyData.location?.longitude}`,
      subText: 'EMERGENCY ALERT',
      color: '#ff0000',
      actions: [
        {
          id: 'respond_help',
          title: '🆘 I can help',
        },
        {
          id: 'acknowledge',
          title: '✅ Acknowledged',
        },
        {
          id: 'call_911',
          title: '📞 Call Emergency',
        },
        {
          id: 'view_location',
          title: '📍 View Location',
        },
      ],
      userInfo: {
        type: 'emergency',
        emergencyId: emergencyData.id,
        senderId: emergencyData.senderId,
        location: emergencyData.location,
        timestamp: emergencyData.timestamp,
      },
    });
    
    // Also show on lock screen if supported
    if (Platform.OS === 'ios') {
      // iOS lock screen notifications are handled by the OS
    } else {
      // Android lock screen notifications
      PushNotification.localNotification({
        ...notificationId,
        message: `EMERGENCY: ${emergencyData.senderName}`,
        ongoing: true,
      });
    }
  }

  async showConnectionStatus(status) {
    const statusMessages = {
      connected: {
        title: '✅ Mesh Network Connected',
        message: `Connected to ${status.deviceCount || 0} devices`,
        priority: 'low',
      },
      disconnected: {
        title: '❌ No Network',
        message: 'No mesh network connections available',
        priority: 'low',
      },
      searching: {
        title: '🔍 Searching Network',
        message: 'Looking for nearby OfflineNet users...',
        priority: 'low',
      },
    };
    
    const message = statusMessages[status];
    if (message) {
      await this.showLocalNotification(message);
    }
  }

  async showBatteryWarning(batteryLevel) {
    await this.showLocalNotification({
      title: '🔋 Low Battery Warning',
      message: `Battery at ${batteryLevel}%. Network usage may be limited.`,
      priority: 'normal',
      sound: 'default',
    });
  }

  async showFileTransferProgress(transferId, progress, filename) {
    await this.showLocalNotification({
      id: `file_transfer_${transferId}`,
      title: 'File Transfer',
      message: `${filename}: ${progress}%`,
      priority: 'normal',
      ongoing: progress < 100,
      progress: {
        max: 100,
        value: progress,
      },
    });
  }

  async cancelNotification(notificationId) {
    PushNotification.cancelLocalNotifications({ id: notificationId });
    this.scheduledNotifications.delete(notificationId);
  }

  async cancelAllNotifications() {
    PushNotification.cancelAllLocalNotifications();
    this.scheduledNotifications.clear();
    this.emergencyNotifications.clear();
  }

  async getBadgeCount() {
    return new Promise((resolve) => {
      if (Platform.OS === 'ios') {
        PushNotificationIOS.getApplicationIconBadgeNumber(resolve);
      } else {
        resolve(0);
      }
    });
  }

  async setBadgeCount(count) {
    if (Platform.OS === 'ios') {
      PushNotificationIOS.setApplicationIconBadgeNumber(count);
    }
  }

  async incrementBadge() {
    const currentCount = await this.getBadgeCount();
    await this.setBadgeCount(currentCount + 1);
  }

  async decrementBadge() {
    const currentCount = await this.getBadgeCount();
    if (currentCount > 0) {
      await this.setBadgeCount(currentCount - 1);
    }
  }

  getScheduledNotifications() {
    return Array.from(this.scheduledNotifications.values());
  }

  getEmergencyNotifications() {
    return Array.from(this.emergencyNotifications);
  }

  async cleanup() {
    console.log('Cleaning up Notification Service...');
    
    // Cancel all scheduled notifications
    this.cancelAllNotifications();
    
    // Remove event listeners
    if (Platform.OS === 'ios') {
      PushNotificationIOS.removeEventListener('localNotification');
    }
    
    this.initialized = false;
  }

  handleIOSNotification(notification) {
    const { data, title, message } = notification;
    this.handleNotification({ data, title, message });
  }
}

export default NotificationService;
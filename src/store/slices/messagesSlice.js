import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import SQLite from 'react-native-sqlite-storage';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../../constants/config';

// Initialize database
const db = SQLite.openDatabase('offlinenet.db');

// Async thunks
export const loadConversations = createAsyncThunk(
  'messages/loadConversations',
  async () => {
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          `SELECT DISTINCT 
            CASE 
              WHEN sender_id = ? THEN recipient_id 
              ELSE sender_id 
            END as contact_id,
            u.username as contact_name,
            u.public_key as contact_key,
            m.content as last_message,
            m.created_at as last_message_time,
            m.message_type
          FROM messages m
          JOIN users u ON (
            u.id = CASE 
              WHEN m.sender_id = ? THEN m.recipient_id 
              ELSE m.sender_id 
            END
          )
          WHERE m.sender_id = ? OR m.recipient_id = ?
          ORDER BY m.created_at DESC
          LIMIT 50`,
          [null, null, null, null], // Will be replaced with actual user ID
          (_, { rows }) => {
            const conversations = [];
            for (let i = 0; i < rows.length; i++) {
              conversations.push(rows.item(i));
            }
            resolve(conversations);
          },
          (_, error) => reject(error)
        );
      });
    });
  }
);

export const loadMessages = createAsyncThunk(
  'messages/loadMessages',
  async (contactId, { getState }) => {
    const userId = getState().user.currentUser?.id;
    
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          `SELECT m.*, u.username as sender_name
           FROM messages m
           LEFT JOIN users u ON m.sender_id = u.id
           WHERE (m.sender_id = ? AND m.recipient_id = ?)
              OR (m.sender_id = ? AND m.recipient_id = ?)
           ORDER BY m.created_at ASC
           LIMIT 100`,
          [userId, contactId, contactId, userId],
          (_, { rows }) => {
            const messages = [];
            for (let i = 0; i < rows.length; i++) {
              messages.push(rows.item(i));
            }
            resolve(messages);
          },
          (_, error) => reject(error)
        );
      });
    });
  }
);

export const sendMessage = createAsyncThunk(
  'messages/sendMessage',
  async ({ content, recipientId, messageType = 'text' }, { getState, dispatch }) => {
    const userId = getState().user.currentUser?.id;
    
    const message = {
      id: uuidv4(),
      sender_id: userId,
      recipient_id: recipientId,
      content: content,
      message_type: messageType,
      encrypted_content: '', // Will be encrypted
      created_at: Date.now(),
      status: 'sending',
    };

    // Save to database
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          `INSERT INTO messages (id, sender_id, recipient_id, content, message_type, encrypted_content, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [message.id, message.sender_id, message.recipient_id, message.content, 
           message.message_type, message.encrypted_content, message.created_at],
          (_, { insertId }) => {
            // Add to local state
            dispatch(messagesSlice.actions.addMessage(message));
            
            // Send via mesh network
            resolve(message);
          },
          (_, error) => reject(error)
        );
      });
    });
  }
);

export const sendGroupMessage = createAsyncThunk(
  'messages/sendGroupMessage',
  async ({ content, groupId, messageType = 'text' }, { getState, dispatch }) => {
    const userId = getState().user.currentUser?.id;
    
    const message = {
      id: uuidv4(),
      sender_id: userId,
      recipient_id: null,
      group_id: groupId,
      content: content,
      message_type: messageType,
      encrypted_content: '',
      created_at: Date.now(),
      status: 'sending',
    };

    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          `INSERT INTO messages (id, sender_id, recipient_id, group_id, content, message_type, encrypted_content, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [message.id, message.sender_id, message.recipient_id, message.group_id,
           message.content, message.message_type, message.encrypted_content, message.created_at],
          (_, { insertId }) => {
            dispatch(messagesSlice.actions.addMessage(message));
            resolve(message);
          },
          (_, error) => reject(error)
        );
      });
    });
  }
);

export const broadcastMessage = createAsyncThunk(
  'messages/broadcastMessage',
  async ({ content, messageType = 'text' }, { getState, dispatch }) => {
    const userId = getState().user.currentUser?.id;
    
    const message = {
      id: uuidv4(),
      sender_id: userId,
      recipient_id: null,
      group_id: null,
      content: content,
      message_type: messageType,
      encrypted_content: '',
      is_broadcast: true,
      created_at: Date.now(),
      status: 'broadcasting',
    };

    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          `INSERT INTO messages (id, sender_id, recipient_id, group_id, content, message_type, encrypted_content, is_broadcast, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [message.id, message.sender_id, message.recipient_id, message.group_id,
           message.content, message.message_type, message.encrypted_content, 
           message.is_broadcast, message.created_at],
          (_, { insertId }) => {
            dispatch(messagesSlice.actions.addMessage(message));
            resolve(message);
          },
          (_, error) => reject(error)
        );
      });
    });
  }
);

export const markMessageAsRead = createAsyncThunk(
  'messages/markAsRead',
  async (messageId) => {
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          `UPDATE messages SET read_at = ? WHERE id = ?`,
          [Date.now(), messageId],
          () => resolve({ messageId, readAt: Date.now() }),
          (_, error) => reject(error)
        );
      });
    });
  }
);

export const deleteMessage = createAsyncThunk(
  'messages/deleteMessage',
  async (messageId, { dispatch }) => {
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          `DELETE FROM messages WHERE id = ?`,
          [messageId],
          () => {
            dispatch(messagesSlice.actions.removeMessage(messageId));
            resolve({ messageId });
          },
          (_, error) => reject(error)
        );
      });
    });
  }
);

const messagesSlice = createSlice({
  name: 'messages',
  initialState: {
    conversations: [],
    currentMessages: [],
    pendingMessages: [],
    broadcastMessages: [],
    isLoading: false,
    error: null,
    typingUsers: [],
  },
  reducers: {
    addMessage: (state, action) => {
      const message = action.payload;
      
      if (message.is_broadcast) {
        state.broadcastMessages.push(message);
      } else if (message.recipient_id === null && message.group_id) {
        state.currentMessages.push(message);
      } else if (message.recipient_id) {
        state.currentMessages.push(message);
      }
      
      // Update conversation list
      const existingConv = state.conversations.find(
        c => c.contact_id === (message.recipient_id || message.sender_id)
      );
      
      if (existingConv) {
        existingConv.last_message = message.content;
        existingConv.last_message_time = message.created_at;
        existingConv.message_type = message.message_type;
      }
    },
    updateMessageStatus: (state, action) => {
      const { messageId, status } = action.payload;
      
      // Update in current messages
      const currentMessage = state.currentMessages.find(m => m.id === messageId);
      if (currentMessage) {
        currentMessage.status = status;
        if (status === 'delivered') {
          currentMessage.delivered_at = Date.now();
        }
      }
      
      // Update in pending messages
      const pendingMessage = state.pendingMessages.find(m => m.id === messageId);
      if (pendingMessage) {
        pendingMessage.status = status;
        if (status === 'delivered' || status === 'failed') {
          // Move from pending to history
          state.pendingMessages = state.pendingMessages.filter(m => m.id !== messageId);
          if (status === 'delivered') {
            state.currentMessages.push(pendingMessage);
          }
        }
      }
    },
    removeMessage: (state, action) => {
      const messageId = action.payload;
      state.currentMessages = state.currentMessages.filter(m => m.id !== messageId);
      state.pendingMessages = state.pendingMessages.filter(m => m.id !== messageId);
      state.broadcastMessages = state.broadcastMessages.filter(m => m.id !== messageId);
    },
    addTypingUser: (state, action) => {
      const userId = action.payload;
      if (!state.typingUsers.includes(userId)) {
        state.typingUsers.push(userId);
      }
    },
    removeTypingUser: (state, action) => {
      const userId = action.payload;
      state.typingUsers = state.typingUsers.filter(id => id !== userId);
    },
    clearCurrentMessages: (state) => {
      state.currentMessages = [];
      state.typingUsers = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadConversations.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loadConversations.fulfilled, (state, action) => {
        state.conversations = action.payload;
        state.isLoading = false;
      })
      .addCase(loadConversations.rejected, (state, action) => {
        state.error = action.error.message;
        state.isLoading = false;
      })
      .addCase(loadMessages.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(loadMessages.fulfilled, (state, action) => {
        state.currentMessages = action.payload;
        state.isLoading = false;
      })
      .addCase(loadMessages.rejected, (state, action) => {
        state.error = action.error.message;
        state.isLoading = false;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        const message = action.payload;
        state.pendingMessages.push(message);
      })
      .addCase(sendGroupMessage.fulfilled, (state, action) => {
        const message = action.payload;
        state.pendingMessages.push(message);
      })
      .addCase(markMessageAsRead.fulfilled, (state, action) => {
        const { messageId, readAt } = action.payload;
        const message = state.currentMessages.find(m => m.id === messageId);
        if (message) {
          message.read_at = readAt;
        }
      });
  },
});

export const {
  addMessage,
  updateMessageStatus,
  removeMessage,
  addTypingUser,
  removeTypingUser,
  clearCurrentMessages,
} = messagesSlice.actions;

export default messagesSlice.reducer;
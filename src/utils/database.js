import { config } from '../constants/config';

// Database initialization and schema setup
const initializeDatabase = () => {
  const dbSchema = {
    version: 1,
    name: 'offlinenet.db',
    tables: [
      {
        name: 'users',
        columns: [
          'id TEXT PRIMARY KEY',
          'username TEXT UNIQUE NOT NULL',
          'public_key TEXT NOT NULL',
          'created_at INTEGER NOT NULL',
          'last_seen INTEGER',
          'is_anonymous BOOLEAN DEFAULT 0',
          'emergency_contact BOOLEAN DEFAULT 0',
        ],
      },
      {
        name: 'messages',
        columns: [
          'id TEXT PRIMARY KEY',
          'sender_id TEXT NOT NULL',
          'recipient_id TEXT',
          'group_id TEXT',
          'content TEXT NOT NULL',
          'message_type TEXT DEFAULT "text"',
          'encrypted_content TEXT NOT NULL',
          'created_at INTEGER NOT NULL',
          'delivered_at INTEGER',
          'read_at INTEGER',
          'is_broadcast BOOLEAN DEFAULT 0',
          ' FOREIGN KEY (sender_id) REFERENCES users (id)',
          ' FOREIGN KEY (recipient_id) REFERENCES users (id)',
        ],
      },
      {
        name: 'emergency_messages',
        columns: [
          'id TEXT PRIMARY KEY',
          'sender_id TEXT NOT NULL',
          'location_lat REAL NOT NULL',
          'location_lng REAL NOT NULL',
          'location_accuracy REAL',
          'message TEXT NOT NULL',
          'created_at INTEGER NOT NULL',
          'hop_count INTEGER DEFAULT 0',
          'relayed_at INTEGER',
          ' FOREIGN KEY (sender_id) REFERENCES users (id)',
        ],
      },
      {
        name: 'file_transfers',
        columns: [
          'id TEXT PRIMARY KEY',
          'sender_id TEXT NOT NULL',
          'recipient_id TEXT',
          'filename TEXT NOT NULL',
          'file_size INTEGER NOT NULL',
          'file_type TEXT NOT NULL',
          'file_path TEXT',
          'created_at INTEGER NOT NULL',
          'completed_at INTEGER',
          'status TEXT DEFAULT "pending"',
          ' FOREIGN KEY (sender_id) REFERENCES users (id)',
          ' FOREIGN KEY (recipient_id) REFERENCES users (id)',
        ],
      },
      {
        name: 'network_nodes',
        columns: [
          'id TEXT PRIMARY KEY',
          'device_id TEXT NOT NULL',
          'ip_address TEXT',
          'last_seen INTEGER NOT NULL',
          'reliability_score REAL DEFAULT 1.0',
          'battery_level INTEGER',
          'connection_type TEXT DEFAULT "ble"',
          'range_meters REAL DEFAULT 0',
        ],
      },
      {
        name: 'groups',
        columns: [
          'id TEXT PRIMARY KEY',
          'name TEXT NOT NULL',
          'created_by TEXT NOT NULL',
          'created_at INTEGER NOT NULL',
          'is_public BOOLEAN DEFAULT 0',
          'max_members INTEGER DEFAULT 50',
          ' FOREIGN KEY (created_by) REFERENCES users (id)',
        ],
      },
      {
        name: 'group_members',
        columns: [
          'group_id TEXT NOT NULL',
          'user_id TEXT NOT NULL',
          'joined_at INTEGER NOT NULL',
          'is_admin BOOLEAN DEFAULT 0',
          'last_read INTEGER',
          ' PRIMARY KEY (group_id, user_id)',
          ' FOREIGN KEY (group_id) REFERENCES groups (id)',
          ' FOREIGN KEY (user_id) REFERENCES users (id)',
        ],
      },
    ],
    indexes: [
      'CREATE INDEX idx_messages_sender ON messages (sender_id)',
      'CREATE INDEX idx_messages_recipient ON messages (recipient_id)',
      'CREATE INDEX idx_messages_created ON messages (created_at)',
      'CREATE INDEX idx_emergency_created ON emergency_messages (created_at)',
      'CREATE INDEX idx_network_nodes_last_seen ON network_nodes (last_seen)',
      'CREATE INDEX idx_group_members_user ON group_members (user_id)',
    ],
  };

  return dbSchema;
};

// Utility functions for database operations
export const databaseUtils = {
  createTables: (db) => {
    const schema = initializeDatabase();
    
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        // Create tables
        schema.tables.forEach(table => {
          const columns = table.columns.join(', ');
          const createTableSQL = `CREATE TABLE IF NOT EXISTS ${table.name} (${columns})`;
          
          tx.executeSql(createTableSQL);
        });
        
        // Create indexes
        schema.indexes.forEach(indexSQL => {
          tx.executeSql(indexSQL);
        });
      }, (error) => {
        reject(error);
      }, () => {
        resolve();
      });
    });
  },

  insertUser: (db, user) => {
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          'INSERT OR REPLACE INTO users (id, username, public_key, created_at, last_seen, is_anonymous) VALUES (?, ?, ?, ?, ?, ?)',
          [user.id, user.username, user.publicKey, user.createdAt, user.lastSeen, user.isAnonymous ? 1 : 0],
          (_, { insertId }) => resolve(insertId),
          (_, error) => reject(error)
        );
      });
    });
  },

  getUsers: (db) => {
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          'SELECT * FROM users ORDER BY last_seen DESC',
          [],
          (_, { rows }) => {
            const users = [];
            for (let i = 0; i < rows.length; i++) {
              users.push(rows.item(i));
            }
            resolve(users);
          },
          (_, error) => reject(error)
        );
      });
    });
  },

  insertMessage: (db, message) => {
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          'INSERT INTO messages (id, sender_id, recipient_id, content, message_type, encrypted_content, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            message.id,
            message.sender_id,
            message.recipient_id,
            message.content,
            message.message_type,
            message.encrypted_content,
            message.created_at,
          ],
          (_, { insertId }) => resolve(insertId),
          (_, error) => reject(error)
        );
      });
    });
  },

  getMessages: (db, userId, contactId, limit = 100) => {
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          `SELECT m.*, u.username as sender_name
           FROM messages m
           LEFT JOIN users u ON m.sender_id = u.id
           WHERE (m.sender_id = ? AND m.recipient_id = ?)
              OR (m.sender_id = ? AND m.recipient_id = ?)
           ORDER BY m.created_at DESC
           LIMIT ?`,
          [userId, contactId, contactId, userId, limit],
          (_, { rows }) => {
            const messages = [];
            for (let i = 0; i < rows.length; i++) {
              messages.push(rows.item(i));
            }
            resolve(messages.reverse()); // Return in chronological order
          },
          (_, error) => reject(error)
        );
      });
    });
  },

  insertEmergencyMessage: (db, emergency) => {
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          'INSERT INTO emergency_messages (id, sender_id, location_lat, location_lng, location_accuracy, message, created_at, hop_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [
            emergency.id,
            emergency.sender_id,
            emergency.location_lat,
            emergency.location_lng,
            emergency.location_accuracy,
            emergency.message,
            emergency.created_at,
            emergency.hop_count,
          ],
          (_, { insertId }) => resolve(insertId),
          (_, error) => reject(error)
        );
      });
    });
  },

  getEmergencyMessages: (db, limit = 50) => {
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          'SELECT * FROM emergency_messages ORDER BY created_at DESC LIMIT ?',
          [limit],
          (_, { rows }) => {
            const emergencies = [];
            for (let i = 0; i < rows.length; i++) {
              emergencies.push(rows.item(i));
            }
            resolve(emergencies);
          },
          (_, error) => reject(error)
        );
      });
    });
  },

  cleanupOldData: (db, daysOld = 30) => {
    const cutoffTime = Date.now() - (daysOld * 24 * 60 * 60 * 1000);
    
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql('DELETE FROM messages WHERE created_at < ?', [cutoffTime]);
        tx.executeSql('DELETE FROM emergency_messages WHERE created_at < ?', [cutoffTime]);
        tx.executeSql('DELETE FROM network_nodes WHERE last_seen < ?', [cutoffTime]);
      }, (error) => {
        reject(error);
      }, () => {
        resolve();
      });
    });
  },
};

export default initializeDatabase;
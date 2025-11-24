import * as CryptoJS from 'crypto-js';
import * as ExpoCrypto from 'expo-crypto';
import Keychain from 'react-native-keychain';
import { v4 as uuidv4 } from 'uuid';

class EncryptionService {
  constructor() {
    this.initialized = false;
    this.keyPairs = new Map();
    this.sessions = new Map();
    this.preKeys = new Map();
    this.identityKeys = new Map();
    this.messageKeys = new Map();
  }

  async initialize() {
    try {
      console.log('Initializing Encryption Service...');
      
      // Generate or load identity keys
      await this.initializeIdentityKeys();
      
      // Generate pre-keys
      await this.generatePreKeys();
      
      // Load existing sessions
      await this.loadSessions();
      
      this.initialized = true;
      console.log('Encryption Service initialized successfully');
      
      return true;
    } catch (error) {
      console.error('Failed to initialize Encryption Service:', error);
      throw error;
    }
  }

  async initializeIdentityKeys() {
    try {
      // Try to load existing keys from secure storage
      const existingKeys = await Keychain.getInternetCredentials('offlinenet-identity');
      
      if (existingKeys) {
        this.identityKeys.set('main', {
          privateKey: existingKeys.password,
          publicKey: existingKeys.username,
          createdAt: Date.now(),
        });
        console.log('Loaded existing identity keys');
      } else {
        // Generate new identity key pair
        const keyPair = await this.generateIdentityKeyPair();
        
        // Store in secure storage
        await Keychain.setInternetCredentials(
          'offlinenet-identity',
          keyPair.publicKey,
          keyPair.privateKey
        );
        
        this.identityKeys.set('main', keyPair);
        console.log('Generated new identity keys');
      }
    } catch (error) {
      console.error('Failed to initialize identity keys:', error);
      throw error;
    }
  }

  async generateIdentityKeyPair() {
    // Generate RSA key pair for identity (in a real implementation, use proper cryptographic libraries)
    const keyPair = {
      privateKey: await this.generateRandomKey(32), // 256-bit key
      publicKey: await this.generateRandomKey(32), // 256-bit key (simplified for demo)
      createdAt: Date.now(),
    };
    
    return keyPair;
  }

  async generatePreKeys() {
    const preKeyCount = 100; // Generate 100 pre-keys
    const currentIdentity = this.identityKeys.get('main');
    
    for (let i = 0; i < preKeyCount; i++) {
      const preKey = {
        keyId: i,
        publicKey: await this.generateRandomKey(32),
        privateKey: await this.generateRandomKey(32),
        used: false,
        createdAt: Date.now(),
      };
      
      this.preKeys.set(`prekey-${i}`, preKey);
    }
    
    console.log(`Generated ${preKeyCount} pre-keys`);
  }

  async generateSessionKey(recipientId) {
    try {
      // Check if session already exists
      const existingSession = this.sessions.get(recipientId);
      if (existingSession) {
        return existingSession.sessionKey;
      }
      
      // Get recipient's public key (would be exchanged during contact setup)
      const recipientPublicKey = await this.getRecipientPublicKey(recipientId);
      if (!recipientPublicKey) {
        throw new Error('Recipient public key not found');
      }
      
      // Perform key exchange (simplified Diffie-Hellman)
      const sessionKey = await this.performKeyExchange(recipientPublicKey);
      
      // Create session
      const session = {
        id: uuidv4(),
        recipientId,
        sessionKey,
        createdAt: Date.now(),
        lastUsed: Date.now(),
        messageChainKey: await this.deriveMessageChainKey(sessionKey),
        ratchetState: {
          ephemeralKey: await this.generateRandomKey(32),
          previousChainLength: 0,
        },
      };
      
      this.sessions.set(recipientId, session);
      await this.saveSession(session);
      
      console.log(`Created new session for ${recipientId}`);
      return sessionKey;
      
    } catch (error) {
      console.error('Failed to generate session key:', error);
      throw error;
    }
  }

  async performKeyExchange(recipientPublicKey) {
    // Simplified key exchange - in real implementation, use proper DH or ECDH
    const currentIdentity = this.identityKeys.get('main');
    const sharedSecret = await this.deriveSharedSecret(currentIdentity.privateKey, recipientPublicKey);
    
    // Derive session key from shared secret
    return await this.deriveKeyFromSecret(sharedSecret, 'session-key');
  }

  async deriveSharedSecret(privateKey, publicKey) {
    // Simplified shared secret derivation
    // In real implementation, use proper cryptographic operations
    return `${privateKey}-${publicKey}`;
  }

  async encryptMessage(message, recipientId) {
    try {
      if (!this.initialized) {
        throw new Error('Encryption service not initialized');
      }
      
      // Get or create session
      let session = this.sessions.get(recipientId);
      if (!session) {
        const sessionKey = await this.generateSessionKey(recipientId);
        session = this.sessions.get(recipientId);
      }
      
      // Perform ratchet step (simplified)
      const newChainKey = await this.stepRatchet(session);
      session.messageChainKey = newChainKey;
      session.lastUsed = Date.now();
      
      // Derive message key from chain key
      const messageKey = await this.deriveMessageKey(session.messageChainKey);
      
      // Encrypt message
      const encryptedContent = await this.encryptWithKey(message, messageKey);
      
      // Create message envelope
      const envelope = {
        type: 'message',
        sender: this.getCurrentUserId(),
        recipient: recipientId,
        messageId: uuidv4(),
        timestamp: Date.now(),
        encryptedContent,
        ephemeralKey: session.ratchetState.ephemeralKey,
        previousChainLength: session.ratchetState.previousChainLength,
      };
      
      // Update message keys for next message
      this.messageKeys.set(envelope.messageId, {
        messageKey,
        chainKey: newChainKey,
        createdAt: Date.now(),
      });
      
      console.log(`Message encrypted for ${recipientId}`);
      return envelope;
      
    } catch (error) {
      console.error('Failed to encrypt message:', error);
      throw error;
    }
  }

  async decryptMessage(envelope, senderId) {
    try {
      if (!this.initialized) {
        throw new Error('Encryption service not initialized');
      }
      
      // Get or create session for sender
      let session = this.sessions.get(senderId);
      if (!session) {
        const sessionKey = await this.generateSessionKey(senderId);
        session = this.sessions.get(senderId);
      }
      
      // Perform ratchet step to align with sender's state
      const alignedChainKey = await this.alignRatchet(session, envelope);
      session.messageChainKey = alignedChainKey;
      session.lastUsed = Date.now();
      
      // Get message key
      const messageKey = await this.deriveMessageKey(session.messageChainKey);
      
      // Decrypt message
      const decryptedContent = await this.decryptWithKey(envelope.encryptedContent, messageKey);
      
      console.log(`Message decrypted from ${senderId}`);
      return {
        ...envelope,
        decryptedContent,
        messageType: 'chat',
      };
      
    } catch (error) {
      console.error('Failed to decrypt message:', error);
      throw error;
    }
  }

  async stepRatchet(session) {
    // Simplified ratchet step - derive new chain key
    const newChainKey = await CryptoJS.HmacSHA256(
      session.messageChainKey,
      'ratchet-step'
    ).toString();
    
    return newChainKey;
  }

  async alignRatchet(session, envelope) {
    // Simplified ratchet alignment
    // In real implementation, handle key shifts, out-of-order messages, etc.
    const alignedKey = await CryptoJS.HmacSHA256(
      session.messageChainKey,
      'ratchet-align'
    ).toString();
    
    return alignedKey;
  }

  async encryptWithKey(message, key) {
    const encrypted = await CryptoJS.AES.encrypt(JSON.stringify(message), key).toString();
    return encrypted;
  }

  async decryptWithKey(encryptedData, key) {
    const decrypted = await CryptoJS.AES.decrypt(encryptedData, key);
    const decryptedString = decrypted.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decryptedString);
  }

  async deriveMessageKey(chainKey) {
    return await CryptoJS.HmacSHA256(chainKey, 'message-key').toString();
  }

  async deriveMessageChainKey(chainKey) {
    return await CryptoJS.HmacSHA256(chainKey, 'chain-key').toString();
  }

  async deriveKeyFromSecret(secret, context) {
    return await CryptoJS.HmacSHA256(secret, context).toString();
  }

  async generateRandomKey(length = 32) {
    const randomBytes = await ExpoCrypto.getRandomBytesAsync(length);
    return Array.from(randomBytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  async getRecipientPublicKey(recipientId) {
    // In a real implementation, this would fetch the recipient's public key
    // from a secure key directory or direct exchange
    const publicKey = await Keychain.getInternetCredentials(`offlinenet-publickey-${recipientId}`);
    return publicKey ? publicKey.username : null;
  }

  async publishPublicKey(userId, publicKey) {
    // Publish user's public key (for other users to find)
    await Keychain.setInternetCredentials(
      `offlinenet-publickey-${userId}`,
      publicKey,
      'public-key'
    );
  }

  async getCurrentUserId() {
    // Get current user ID from app state or storage
    const userData = await Keychain.getInternetCredentials('offlinenet-user');
    return userData ? userData.username : null;
  }

  async rotateIdentityKey() {
    console.log('Rotating identity key...');
    
    // Generate new identity key pair
    const newKeyPair = await this.generateIdentityKeyPair();
    
    // Update in secure storage
    await Keychain.setInternetCredentials(
      'offlinenet-identity',
      newKeyPair.publicKey,
      newKeyPair.privateKey
    );
    
    // Update in memory
    this.identityKeys.set('main', newKeyPair);
    
    // Invalidate existing sessions
    this.sessions.clear();
    
    // Generate new pre-keys
    await this.generatePreKeys();
    
    console.log('Identity key rotated successfully');
  }

  async saveSession(session) {
    try {
      await Keychain.setInternetCredentials(
        `offlinenet-session-${session.recipientId}`,
        JSON.stringify(session),
        session.sessionKey
      );
    } catch (error) {
      console.error('Failed to save session:', error);
    }
  }

  async loadSessions() {
    try {
      // This would load all saved sessions from keychain
      // For demo purposes, we'll just log
      console.log('Loading sessions from secure storage...');
    } catch (error) {
      console.error('Failed to load sessions:', error);
    }
  }

  getSessionInfo(recipientId) {
    const session = this.sessions.get(recipientId);
    if (!session) return null;
    
    return {
      recipientId: session.recipientId,
      createdAt: session.createdAt,
      lastUsed: session.lastUsed,
      isActive: Date.now() - session.lastUsed < 24 * 60 * 60 * 1000, // Active if used in last 24 hours
    };
  }

  getAllSessions() {
    const sessions = [];
    for (const [recipientId, session] of this.sessions) {
      sessions.push(this.getSessionInfo(recipientId));
    }
    return sessions;
  }

  async cleanup() {
    console.log('Cleaning up Encryption Service...');
    
    // Clean up expired sessions
    const expiryTime = Date.now() - (7 * 24 * 60 * 60 * 1000); // 7 days
    const expiredSessions = [];
    
    for (const [recipientId, session] of this.sessions) {
      if (session.lastUsed < expiryTime) {
        expiredSessions.push(recipientId);
      }
    }
    
    expiredSessions.forEach(recipientId => {
      this.sessions.delete(recipientId);
    });
    
    // Clean up used pre-keys
    let usedPreKeys = 0;
    for (const [keyId, preKey] of this.preKeys) {
      if (preKey.used) {
        this.preKeys.delete(keyId);
        usedPreKeys++;
      }
    }
    
    console.log(`Cleaned up ${expiredSessions.length} expired sessions and ${usedPreKeys} used pre-keys`);
  }

  getEncryptionStats() {
    return {
      initialized: this.initialized,
      activeSessions: this.sessions.size,
      availablePreKeys: Array.from(this.preKeys.values()).filter(k => !k.used).length,
      usedPreKeys: Array.from(this.preKeys.values()).filter(k => k.used).length,
      hasIdentityKey: this.identityKeys.has('main'),
    };
  }
}

export default EncryptionService;
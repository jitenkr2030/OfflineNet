# OfflineNet - The Internet-Free Communication App

![OfflineNet Logo](https://img.shields.io/badge/OfflineNet-v1.0.0-blue)

OfflineNet is a production-grade peer-to-peer mesh networking mobile application that enables secure, offline communication through Bluetooth LE, WiFi Direct, and mesh routing. Designed for disaster scenarios, censorship situations, and remote areas where traditional internet connectivity is unavailable or restricted.

## 🚀 Features

### Core Communication
- **Peer-to-Peer Messaging**: Direct encrypted communication between devices
- **Mesh Networking**: Messages route through multiple devices to reach distant recipients
- **Store-and-Forward**: Messages persist and relay when devices reconnect
- **Group Chat**: Multi-user conversations within mesh network range
- **File Sharing**: Secure transfer of images, documents, and media files

### Emergency Features
- **SOS Broadcasting**: One-tap emergency alerts to all nearby devices
- **Location Sharing**: GPS-based emergency location transmission
- **Emergency Responses**: Community-based help coordination
- **Automatic Relaying**: Emergency messages hop through network for maximum reach

### Privacy & Security
- **End-to-End Encryption**: Signal Protocol implementation for message security
- **Anonymous Mode**: Communicate without revealing identity
- **Forward Secrecy**: Messages can't be decrypted even if keys are compromised
- **Local Storage**: All data stored encrypted on-device only

### Network Management
- **Automatic Discovery**: Find nearby OfflineNet users automatically
- **Battery Optimization**: Intelligent power management for extended use
- **Connection Monitoring**: Real-time network status and device connectivity
- **Range Extension**: Multi-hop message routing for broader coverage

## 🏗️ Architecture

```
┌─────────────────────────────────────────────┐
│           OfflineNet System                 │
├─────────────────────────────────────────────┤
│  UI Layer (React Native)                    │
│  ├── Chat Interface                         │
│  ├── Emergency System                       │
│  ├── Network Map                           │
│  └── Settings & Configuration               │
├─────────────────────────────────────────────┤
│  Mesh Networking Layer                      │
│  ├── Bluetooth LE Mesh                     │
│  ├── WiFi Direct P2P                       │
│  └── Store-and-Forward Routing             │
├─────────────────────────────────────────────┤
│  Encryption Layer                           │
│  ├── Signal Protocol                       │
│  ├── Key Management                        │
│  └── Anonymous Mode                        │
├─────────────────────────────────────────────┤
│  Local Storage                              │
│  ├── SQLite Database                       │
│  ├── Encrypted Messages                    │
│  └── File Cache                            │
└─────────────────────────────────────────────┘
```

## 🛠️ Technology Stack

### Frontend
- **React Native** - Cross-platform mobile development
- **Expo** - Development framework and tooling
- **Redux Toolkit** - State management
- **React Navigation** - Navigation and routing

### Networking
- **react-native-ble-plx** - Bluetooth Low Energy mesh networking
- **react-native-wifi-reborn** - WiFi Direct peer-to-peer connections
- **NetInfo** - Network state monitoring

### Security & Encryption
- **Signal Protocol** - End-to-end encryption implementation
- **react-native-keychain** - Secure credential storage
- **Expo Crypto** - Cryptographic operations

### Storage & Database
- **react-native-sqlite-storage** - Local database
- **AsyncStorage** - Simple key-value storage
- **react-native-fs** - File system operations

### Maps & Location
- **react-native-maps** - Map visualization
- **react-native-geolocation-service** - GPS location services
- **react-native-permissions** - Location and permission handling

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- React Native CLI
- iOS: Xcode 12+
- Android: Android Studio 2020.3+

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/your-org/offlinenet.git
cd offlinenet
```

2. **Install dependencies**
```bash
npm install
# or
yarn install
```

3. **Configure native dependencies**
```bash
npx expo install
npx react-native install
```

4. **iOS setup** (for iOS development)
```bash
cd ios && pod install && cd ..
```

5. **Start the development server**
```bash
npm start
# or
expo start
```

6. **Run on device/simulator**
```bash
# iOS
npm run ios
expo run:ios

# Android
npm run android
expo run:android
```

## 📱 Usage

### Starting a Conversation
1. Open OfflineNet app
2. Tap the chat button (+) in the bottom navigation
3. App automatically discovers nearby users
4. Select a user to start chatting
5. Messages route through mesh network if needed

### Emergency SOS
1. Tap "Emergency" tab in bottom navigation
2. Tap the large red "SEND SOS" button
3. App automatically gets your location
4. Add optional message details
5. Alert broadcasts to all nearby devices

### Network Monitoring
1. Tap "Network" tab to view mesh topology
2. See discovered devices and connection status
3. Monitor battery levels and network range
4. Manage connections and sync settings

## 🔧 Configuration

### Bluetooth Permissions (Android)
Add to `android/app/src/main/AndroidManifest.xml`:
```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.BLUETOOTH" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" />
```

### iOS Location Permissions
Add to `ios/YourApp/Info.plist`:
```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>This app needs location access to find nearby users for mesh networking.</string>
```

### Configuration Constants
Edit `src/constants/config.js`:
```javascript
export const config = {
  MESH_DISCOVERY_INTERVAL: 5000,
  MESH_MAX_HOPS: 10,
  EMERGENCY_RELAY_LIMIT: 10,
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  // ... more settings
};
```

## 🧪 Testing

### Unit Tests
```bash
npm test
```

### Integration Tests
```bash
npm run test:integration
```

### Mesh Network Testing
1. Test with multiple devices in close proximity
2. Verify message routing through intermediate nodes
3. Test emergency broadcast functionality
4. Validate encryption and security features

## 📦 Building for Production

### Android
```bash
expo build:android
```

### iOS
```bash
expo build:ios
```

### Production Configuration
- Update `app.json` with production app identifiers
- Configure secure key storage
- Set up production encryption keys
- Test thoroughly on physical devices

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

### Development Guidelines
- Follow React Native best practices
- Implement comprehensive error handling
- Add tests for new features
- Update documentation
- Ensure cross-platform compatibility

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Emergency Use

OfflineNet is designed for critical communication scenarios:

- **Natural Disasters**: When cell towers are damaged
- **Internet Shutdowns**: During government restrictions
- **Remote Areas**: With poor cellular coverage
- **Protest/Security**: For secure communication under surveillance
- **Emergency Response**: Coordinating rescue efforts

## 🔒 Security

- All messages are encrypted end-to-end using Signal Protocol
- No central servers or data collection
- Anonymous communication modes available
- Perfect forward secrecy implemented
- Regular security audits and updates

## 🌐 Future Roadmap

### Phase 2 Features
- [ ] Voice messaging in mesh network
- [ ] Offline map integration with OpenStreetMap
- [ ] Community bulletin boards
- [ ] Multi-language support
- [ ] Battery optimization algorithms

### Phase 3 Features  
- [ ] Drone relay nodes for extended range
- [ ] Offline payment systems
- [ ] Educational content distribution
- [ ] Integration with emergency services
- [ ] Enterprise mesh networks

### Phase 4 Features
- [ ] Solar-powered mesh routers
- [ ] Satellite relay integration
- [ ] AI-powered network optimization
- [ ] Crisis management dashboards
- [ ] International coordination protocols

## 📞 Support

- **Emergency Issues**: Use in-app emergency feature
- **Technical Support**: GitHub Issues
- **Security Reports**: security@offlinenet.org
- **Feature Requests**: GitHub Discussions

## 🙏 Acknowledgments

- Signal Protocol implementation by Open Whisper Systems
- Mesh networking research from academic institutions
- Open source community contributions
- Beta testers and early adopters

---

**Made with ❤️ by MiniMax Agent**

*OfflineNet - Connecting people when the world disconnects*
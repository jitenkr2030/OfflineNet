#!/bin/bash

# OfflineNet Build Script
# This script handles building and deploying the OfflineNet app for production

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
APP_NAME="OfflineNet"
IOS_BUNDLE_ID="com.offlinenet.app"
ANDROID_PACKAGE="com.offlinenet.app"
VERSION="1.0.0"
BUILD_NUMBER=$(date +%Y%m%d%H%M)

echo -e "${BLUE}Building ${APP_NAME} v${VERSION} (${BUILD_NUMBER})${NC}"

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}Node.js is not installed. Please install Node.js 16+${NC}"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}npm is not installed.${NC}"
    exit 1
fi

# Check if Expo CLI is installed
if ! command -v expo &> /dev/null; then
    echo -e "${YELLOW}Installing Expo CLI...${NC}"
    npm install -g @expo/cli
fi

# Install dependencies
echo -e "${YELLOW}Installing dependencies...${NC}"
npm install

# Clean previous builds
echo -e "${YELLOW}Cleaning previous builds...${NC}"
rm -rf dist/
rm -rf build/
rm -rf .expo/
rm -rf node_modules/.cache/

# Type checking (if TypeScript is used)
if [ -f "tsconfig.json" ]; then
    echo -e "${YELLOW}Running TypeScript checks...${NC}"
    npx tsc --noEmit
fi

# Linting
if [ -f ".eslintrc.js" ] || [ -f ".eslintrc.json" ]; then
    echo -e "${YELLOW}Running ESLint...${NC}"
    npx eslint . --ext .js,.jsx,.ts,.tsx
fi

# Tests
if [ -f "jest.config.js" ] || [ -f "package.json" ] && grep -q '"test"' package.json; then
    echo -e "${YELLOW}Running tests...${NC}"
    npm test
fi

# Expo doctor - check project health
echo -e "${YELLOW}Running Expo doctor...${NC}"
npx expo doctor

# Android build
build_android() {
    echo -e "${BLUE}Building Android APK...${NC}"
    
    # Pre-build for Android
    npx expo prebuild --platform android
    
    # Build Android APK
    cd android
    ./gradlew assembleRelease
    cd ..
    
    echo -e "${GREEN}Android build completed!${NC}"
    echo -e "${GREEN}APK location: android/app/build/outputs/apk/release/app-release.apk${NC}"
}

# iOS build
build_ios() {
    echo -e "${BLUE}Building iOS app...${NC}"
    
    # Pre-build for iOS
    npx expo prebuild --platform ios
    
    # Install iOS dependencies
    cd ios
    pod install
    cd ..
    
    # Build iOS app (requires Xcode)
    if command -v xcodebuild &> /dev/null; then
        xcodebuild -workspace ios/OfflineNet.xcworkspace -scheme OfflineNet archive -archivePath build/OfflineNet.xcarchive
        echo -e "${GREEN}iOS build completed!${NC}"
    else
        echo -e "${YELLOW}Xcode not found. Skipping iOS archive.${NC}"
    fi
}

# Web build
build_web() {
    echo -e "${BLUE}Building web version...${NC}"
    
    # Build web version
    npx expo export:web
    
    echo -e "${GREEN}Web build completed!${NC}"
    echo -e "${GREEN}Web files location: dist/${NC}"
}

# Create builds based on command line argument
case "$1" in
    "android")
        build_android
        ;;
    "ios")
        build_ios
        ;;
    "web")
        build_web
        ;;
    "all")
        build_android
        build_ios
        build_web
        ;;
    *)
        echo -e "${YELLOW}Usage: $0 [android|ios|web|all]${NC}"
        echo -e "${YELLOW}Building all platforms...${NC}"
        build_android
        build_ios
        build_web
        ;;
esac

# Create release notes
echo -e "${YELLOW}Creating release notes...${NC}"
cat > RELEASE_NOTES.md << EOF
# OfflineNet Release v${VERSION} (${BUILD_NUMBER})

## Build Information
- Build Number: ${BUILD_NUMBER}
- Build Date: $(date)
- Platform: $(uname -s) $(uname -m)

## Features
- P2P mesh networking communication
- End-to-end encryption
- Emergency SOS system
- Offline file sharing
- Anonymous messaging mode
- Cross-platform compatibility (iOS, Android, Web)

## Security
- Signal Protocol implementation
- Perfect forward secrecy
- Anonymous communication modes
- Local encrypted storage

## Emergency Features
- One-tap SOS broadcasting
- Location-based emergency alerts
- Community response coordination
- Automatic message relaying

## Installation
See README.md for installation instructions.

## Support
- GitHub: https://github.com/your-org/offlinenet
- Documentation: https://docs.offlinenet.org
- Security: security@offlinenet.org
EOF

# Create app info file
echo -e "${YELLOW}Creating app info...${NC}"
cat > app-info.json << EOF
{
  "appName": "${APP_NAME}",
  "version": "${VERSION}",
  "buildNumber": "${BUILD_NUMBER}",
  "bundleId": "${IOS_BUNDLE_ID}",
  "packageName": "${ANDROID_PACKAGE}",
  "buildDate": "$(date -Iseconds)",
  "platform": "$(uname -s)",
  "architecture": "$(uname -m)",
  "nodeVersion": "$(node --version)",
  "npmVersion": "$(npm --version)"
}
EOF

# Generate checksums
echo -e "${YELLOW}Generating checksums...${NC}"
if [ -f "android/app/build/outputs/apk/release/app-release.apk" ]; then
    sha256sum android/app/build/outputs/apk/release/app-release.apk > android-app-checksum.txt
fi

if [ -f "dist/index.html" ]; then
    sha256sum dist/index.html > web-checksum.txt
fi

# Summary
echo -e "${GREEN}================================${NC}"
echo -e "${GREEN}Build completed successfully!${NC}"
echo -e "${GREEN}================================${NC}"
echo ""
echo -e "${BLUE}Files created:${NC}"
echo -e "  • RELEASE_NOTES.md - Release information"
echo -e "  • app-info.json - Build information"
if [ -f "android-app-checksum.txt" ]; then
    echo -e "  • android-app-checksum.txt - APK checksums"
fi
if [ -f "web-checksum.txt" ]; then
    echo -e "  • web-checksum.txt - Web checksums"
fi
echo ""
echo -e "${BLUE}Build artifacts:${NC}"
if [ -f "android/app/build/outputs/apk/release/app-release.apk" ]; then
    echo -e "  • Android APK: android/app/build/outputs/apk/release/app-release.apk"
fi
if [ -d "dist" ]; then
    echo -e "  • Web Build: dist/"
fi
if [ -d "build" ]; then
    echo -e "  • iOS Archive: build/OfflineNet.xcarchive"
fi
echo ""
echo -e "${GREEN}Ready for distribution!${NC}"
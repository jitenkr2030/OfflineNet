# OfflineNet Workspace Organization

This workspace has been organized into logical categories for better maintainability and navigation.

## Directory Structure

### 📁 `/src` - Source Code
Main application source code for the OfflineNet mesh networking application
- **constants/**: Configuration constants (colors.js, config.js)
- **screens/**: React Native UI screens
- **services/**: Core business logic services
- **store/**: Redux state management
- **utils/**: Utility functions

### 📁 `/docs` - Documentation
Project documentation organized by type
- **reports/**: Phase implementation reports and summaries
- **technical/**: Technical specifications and architecture diagrams
- **implementation/**: Implementation guides and summaries

### 📁 `/tests` - Testing
Organized test suites for comprehensive testing
- **unit/**: Unit tests for individual components
- **integration/**: Integration tests for service interactions  
- **e2e/**: End-to-end testing scenarios

### 📁 `/config` - Configuration
Project configuration files
- **package.json**: Dependencies and scripts
- **app.json**: React Native app configuration
- **workspace.json**: Workspace settings
- **pyproject.toml**: Python project configuration

### 📁 `/utils` - Utility Tools
Supporting tools and external dependencies
- **browser/**: Browser automation utilities
- **external_api/**: External API integrations
- **lib/**: Library files

### 📁 `/data` - Data Files
Application data and assets
- **imgs/**: Image assets and screenshots

### 📁 `/build` - Build Scripts
Build and deployment scripts
- **build.sh**: Main build script

### 📁 `/artifacts` - Build Artifacts
Generated build outputs and temporary files

## Key Files in Root
- **App.js**: Main React Native application entry point
- **.gitignore**: Git ignore rules
- **tmp/**: Temporary files (symbolic link)

## Usage Notes

1. **Development**: Work primarily in `/src` directory for application code
2. **Documentation**: Reference `/docs` for implementation details and reports
3. **Testing**: Use `/tests` structure for organized testing
4. **Configuration**: Manage project settings in `/config`
5. **Utilities**: Leverage tools in `/utils` for development support

This organization supports:
- Clear separation of concerns
- Easy navigation and maintenance
- Scalable project structure
- Team collaboration efficiency
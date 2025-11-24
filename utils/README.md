# Utility Tools Directory

Supporting tools, external integrations, and development utilities for the OfflineNet project.

## Structure

### 📁 `/external_api`
External API integrations and data sources:
- **data_sources/**: Various data source implementations
  - Booking, commodities, metal, patents, Pinterest, scholar, TripAdvisor, Twitter, Yahoo sources
- **function_utils.py**: Utility functions for API operations
- **mcp_function_list.json**: Function definitions and metadata

### 📁 `/browser`  
Browser automation and web interaction tools:
- **global_browser.py**: Global browser automation utilities
- **browser_extension/**: Browser extension components
  - **error_capture/**: Error capture and logging

### 📁 `/lib`
Library files and shared utilities:
- Currently empty, available for shared libraries

## Usage

These utilities support the main application development:
- External API integrations for data retrieval
- Browser automation for testing and web interactions
- Shared libraries for common functionality

### Development Notes

- Browser tools support automated testing workflows
- External APIs provide data sources for application features
- All utilities are designed to be modular and reusable
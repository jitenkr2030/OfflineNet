# Testing Directory

Organized test suites for the OfflineNet project ensuring comprehensive coverage.

## Structure

### 📁 `/unit`
Unit tests for individual components and functions:
- Component-level testing
- Service unit tests
- Utility function tests
- State management tests

### 📁 `/integration` 
Integration tests for service interactions and workflows:
- Service integration tests
- API interaction tests
- Cross-component communication tests
- Phase 2-4 integration scenarios

### 📁 `/e2e`
End-to-end testing scenarios:
- Complete user workflows
- Cross-screen navigation tests
- Full application behavior validation
- Final validation testing

## Test Execution

### Running All Tests
```bash
# From project root
npm test
```

### Running Specific Test Suites
```bash
# Unit tests only
npm run test:unit

# Integration tests
npm run test:integration

# End-to-end tests
npm run test:e2e
```

## Test Organization

- Tests are organized by functionality and scope
- Each test file follows naming convention: `[ComponentName].test.js`
- Integration tests cover phase-specific features
- E2E tests validate complete user journeys

## Current Test Status

- Phase 1 (Voice Calling): ✅ Comprehensive coverage
- Phase 2 (Emergency Calling): ✅ Complete testing
- Phase 3 (Advanced Features): ✅ High coverage
- Phase 4 (Integration & Polish): ✅ 88% pass rate (13 tests need updates)
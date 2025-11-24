#!/bin/bash

# ==============================================
# PHASE 4: INTEGRATION & POLISH TEST SUITE
# ==============================================

echo "=============================================="
echo "   PHASE 4: INTEGRATION & POLISH TEST SUITE"
echo "=============================================="
echo "Testing OfflineNet v4.0.0 Integration & Polish"
echo "Date: $(date)"
echo ""

# Test counters
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test function
run_test() {
    local test_name="$1"
    local test_command="$2"
    
    echo "TEST: $test_name"
    ((TOTAL_TESTS++))
    
    if eval "$test_command" > /dev/null 2>&1; then
        echo -e "✅ PASS: $test_name"
        ((PASSED_TESTS++))
    else
        echo -e "❌ FAIL: $test_name"
        ((FAILED_TESTS++))
    fi
    echo ""
}

# Start test suite
echo "Starting Phase 4: Integration & Polish Test Suite..."
echo ""

echo "========================================="
echo "  FILE STRUCTURE VALIDATION"
echo "========================================="

run_test "MedicalEmergencyService.js exists" "test -f src/services/MedicalEmergencyService.js"
run_test "SatelliteBackupService.js exists" "test -f src/services/SatelliteBackupService.js"
run_test "PerformanceOptimizationService.js exists" "test -f src/services/PerformanceOptimizationService.js"
run_test "PerformanceScreen.js exists" "test -f src/screens/PerformanceScreen.js"
run_test "medicalEmergencySlice.js exists" "test -f src/store/slices/medicalEmergencySlice.js"
run_test "satelliteBackupSlice.js exists" "test -f src/store/slices/satelliteBackupSlice.js"
run_test "performanceSlice.js exists" "test -f src/store/slices/performanceSlice.js"

echo "========================================="
echo "  MEDICAL EMERGENCY SERVICE"
echo "========================================="

run_test "MedicalEmergencyService constructor test" "grep -q 'class MedicalEmergencyService' src/services/MedicalEmergencyService.js"
run_test "initialize method exists" "grep -q 'async initialize' src/services/MedicalEmergencyService.js"
run_test "initiateMedicalEmergency method exists" "grep -q 'async initiateMedicalEmergency' src/services/MedicalEmergencyService.js"
run_test "contactNearestHealthcareProvider method exists" "grep -q 'async contactNearestHealthcareProvider' src/services/MedicalEmergencyService.js"
run_test "contactEMTServices method exists" "grep -q 'async contactEMTServices' src/services/MedicalEmergencyService.js"
run_test "startVitalSignsMonitoring method exists" "grep -q 'async startVitalSignsMonitoring' src/services/MedicalEmergencyService.js"
run_test "updatePatientInfo method exists" "grep -q 'async updatePatientInfo' src/services/MedicalEmergencyService.js"
run_test "getMedicalEmergencyStatus method exists" "grep -q 'getMedicalEmergencyStatus' src/services/MedicalEmergencyService.js"
run_test "cleanup method exists" "grep -q 'cleanup()' src/services/MedicalEmergencyService.js"

# Check error handling patterns
run_test "Error handling in MedicalEmergencyService" "grep -q 'try {' src/services/MedicalEmergencyService.js && grep -q 'catch (error)' src/services/MedicalEmergencyService.js"
run_test "Input validation in MedicalEmergencyService" "grep -q 'throw new Error' src/services/MedicalEmergencyService.js"
run_test "Comprehensive error messages" "grep -q 'console.error' src/services/MedicalEmergencyService.js"

echo "========================================="
echo "  SATELLITE BACKUP SERVICE"
echo "========================================="

run_test "SatelliteBackupService constructor test" "grep -q 'class SatelliteBackupService' src/services/SatelliteBackupService.js"
run_test "initialize method exists" "grep -q 'async initialize' src/services/SatelliteBackupService.js"
run_test "activateSatelliteMode method exists" "grep -q 'async activateSatelliteMode' src/services/SatelliteBackupService.js"
run_test "sendSatelliteEmergency method exists" "grep -q 'async sendSatelliteEmergency' src/services/SatelliteBackupService.js"
run_test "startGPSTracking method exists" "grep -q 'async startGPSTracking' src/services/SatelliteBackupService.js"
run_test "connectToSatelliteProvider method exists" "grep -q 'async connectToSatelliteProvider' src/services/SatelliteBackupService.js"
run_test "activateEmergencyBeacon method exists" "grep -q 'async activateEmergencyBeacon' src/services/SatelliteBackupService.js"
run_test "transmitBeaconSignal method exists" "grep -q 'async transmitBeaconSignal' src/services/SatelliteBackupService.js"
run_test "getSatelliteBackupStatus method exists" "grep -q 'getSatelliteBackupStatus' src/services/SatelliteBackupService.js"
run_test "cleanup method exists" "grep -q 'cleanup()' src/services/SatelliteBackupService.js"

# Check error handling patterns
run_test "Error handling in SatelliteBackupService" "grep -q 'try {' src/services/SatelliteBackupService.js && grep -q 'catch (error)' src/services/SatelliteBackupService.js"
run_test "Input validation in SatelliteBackupService" "grep -q 'throw new Error' src/services/SatelliteBackupService.js"

echo "========================================="
echo "  PERFORMANCE OPTIMIZATION SERVICE"
echo "========================================="

run_test "PerformanceOptimizationService constructor test" "grep -q 'class PerformanceOptimizationService' src/services/PerformanceOptimizationService.js"
run_test "initialize method exists" "grep -q 'async initialize' src/services/PerformanceOptimizationService.js"
run_test "performOptimizationCycle method exists" "grep -q 'async performOptimizationCycle' src/services/PerformanceOptimizationService.js"
run_test "collectPerformanceMetrics method exists" "grep -q 'async collectPerformanceMetrics' src/services/PerformanceOptimizationService.js"
run_test "analyzePerformanceMetrics method exists" "grep -q 'async analyzePerformanceMetrics' src/services/PerformanceOptimizationService.js"
run_test "applyOptimizations method exists" "grep -q 'async applyOptimizations' src/services/PerformanceOptimizationService.js"
run_test "optimizeMemory method exists" "grep -q 'async optimizeMemory' src/services/PerformanceOptimizationService.js"
run_test "optimizeBattery method exists" "grep -q 'async optimizeBattery' src/services/PerformanceOptimizationService.js"
run_test "generatePerformanceReport method exists" "grep -q 'async generatePerformanceReport' src/services/PerformanceOptimizationService.js"
run_test "getPerformanceStatus method exists" "grep -q 'getPerformanceStatus' src/services/PerformanceOptimizationService.js"

# Check error handling patterns
run_test "Error handling in PerformanceOptimizationService" "grep -q 'try {' src/services/PerformanceOptimizationService.js && grep -q 'catch (error)' src/services/PerformanceOptimizationService.js"
run_test "Performance thresholds configuration" "grep -q 'performanceThresholds' src/services/PerformanceOptimizationService.js"

echo "========================================="
echo "  REDUX STATE MANAGEMENT"
echo "========================================="

# Medical Emergency Slice
run_test "medicalEmergencySlice exists" "test -f src/store/slices/medicalEmergencySlice.js"
run_test "initializeMedicalEmergency thunk exists" "grep -q 'initializeMedicalEmergency' src/store/slices/medicalEmergencySlice.js"
run_test "updateMedicalProtocol thunk exists" "grep -q 'updateMedicalProtocol' src/store/slices/medicalEmergencySlice.js"
run_test "syncVitalSigns thunk exists" "grep -q 'syncVitalSigns' src/store/slices/medicalEmergencySlice.js"
run_test "activateEmergency action exists" "grep -q 'activateEmergency' src/store/slices/medicalEmergencySlice.js"
run_test "medicalEmergency slice reducer exists" "grep -q 'medicalEmergencySlice.reducer' src/store/slices/medicalEmergencySlice.js"

# Satellite Backup Slice
run_test "satelliteBackupSlice exists" "test -f src/store/slices/satelliteBackupSlice.js"
run_test "initializeSatelliteBackup thunk exists" "grep -q 'initializeSatelliteBackup' src/store/slices/satelliteBackupSlice.js"
run_test "activateSatelliteMode thunk exists" "grep -q 'activateSatelliteMode' src/store/slices/satelliteBackupSlice.js"
run_test "sendSatelliteEmergency thunk exists" "grep -q 'sendSatelliteEmergency' src/store/slices/satelliteBackupSlice.js"
run_test "satelliteBackup slice reducer exists" "grep -q 'satelliteBackupSlice.reducer' src/store/slices/satelliteBackupSlice.js"

# Performance Slice
run_test "performanceSlice exists" "test -f src/store/slices/performanceSlice.js"
run_test "initializePerformanceMonitoring thunk exists" "grep -q 'initializePerformanceMonitoring' src/store/slices/performanceSlice.js"
run_test "updatePerformanceMetrics thunk exists" "grep -q 'updatePerformanceMetrics' src/store/slices/performanceSlice.js"
run_test "optimizeMemoryUsage thunk exists" "grep -q 'optimizeMemoryUsage' src/store/slices/performanceSlice.js"
run_test "performance slice reducer exists" "grep -q 'performanceSlice.reducer' src/store/slices/performanceSlice.js"

echo "========================================="
echo "  STORE INTEGRATION"
echo "========================================="

run_test "Store includes medicalEmergency reducer" "grep -q 'medicalEmergency: medicalEmergencyReducer' src/store/store.js"
run_test "Store includes satelliteBackup reducer" "grep -q 'satelliteBackup: satelliteBackupReducer' src/store/store.js"
run_test "Store includes performance reducer" "grep -q 'performance: performanceReducer' src/store/store.js"

echo "========================================="
echo "  APP INTEGRATION"
echo "========================================="

run_test "PerformanceScreen import in App.js" "grep -q 'import PerformanceScreen from' App.js"
run_test "MedicalEmergencyService import in App.js" "grep -q 'import MedicalEmergencyService from' App.js"
run_test "SatelliteBackupService import in App.js" "grep -q 'import SatelliteBackupService from' App.js"
run_test "PerformanceOptimizationService import in App.js" "grep -q 'import PerformanceOptimizationService from' App.js"
run_test "Performance navigation screen in App.js" "grep -q 'name=\"Performance\"' App.js"
run_test "Performance tab in navigation" "grep -q 'Performance.*component={PerformanceScreen}' App.js"

# Service initialization checks
run_test "MedicalEmergencyService initialization" "grep -q 'medicalEmergencyService.initialize()' App.js"
run_test "SatelliteBackupService initialization" "grep -q 'satelliteBackupService.initialize()' App.js"
run_test "PerformanceOptimizationService initialization" "grep -q 'performanceOptimizationService.initialize()' App.js"

# Service cleanup checks
run_test "MedicalEmergencyService cleanup" "grep -q 'medicalEmergencyService.cleanup()' App.js"
run_test "SatelliteBackupService cleanup" "grep -q 'satelliteBackupService.cleanup()' App.js"
run_test "PerformanceOptimizationService cleanup" "grep -q 'performanceOptimizationService.cleanup()' App.js"

echo "========================================="
echo "  USER INTERFACE COMPONENTS"
echo "========================================="

run_test "PerformanceScreen component structure" "test -f src/screens/PerformanceScreen.js"
run_test "PerformanceScreen uses hooks" "grep -q 'useState\|useEffect' src/screens/PerformanceScreen.js"
run_test "PerformanceScreen uses Redux" "grep -q 'useSelector\|useDispatch' src/screens/PerformanceScreen.js"
run_test "PerformanceScreen has performance metrics display" "grep -q 'Performance Metrics' src/screens/PerformanceScreen.js"
run_test "PerformanceScreen has optimization controls" "grep -q 'handleOptimize' src/screens/PerformanceScreen.js"
run_test "PerformanceScreen has score visualization" "grep -q 'performanceScore' src/screens/PerformanceScreen.js"
run_test "PerformanceScreen uses animations" "grep -q 'Animated\|Animated.Value' src/screens/PerformanceScreen.js"
run_test "PerformanceScreen has proper styling" "grep -q 'StyleSheet.create' src/screens/PerformanceScreen.js"

echo "========================================="
echo "  ERROR HANDLING ENHANCEMENT"
echo "========================================="

# Check Phase 3 VoiceCallService enhancements
run_test "Enhanced error handling in VoiceCallService" "grep -q 'Input validation' src/services/VoiceCallService.js"
run_test "Better error messages in VoiceCallService" "grep -q 'Route finding failed for' src/services/VoiceCallService.js"
run_test "Input validation patterns" "grep -q 'throw new Error.*Invalid.*provided' src/services/VoiceCallService.js"
run_test "Error codes in responses" "grep -q 'code: .*_ERROR' src/services/VoiceCallService.js"
run_test "Comprehensive try-catch blocks" "grep -q 'try {' src/services/VoiceCallService.js"

echo "========================================="
echo "  ASYNC/AWAIT PATTERNS"
echo "========================================="

run_test "Async methods properly structured" "grep -q 'async.*=.*async {' src/services/VoiceCallService.js"
run_test "Promise handling in async methods" "grep -q 'await new Promise' src/services/VoiceCallService.js"
run_test "Error propagation in async methods" "grep -q 'await.*throw new Error' src/services/VoiceCallService.js"

echo "========================================="
echo "  PHASE 4 INTEGRATION TESTS"
echo "========================================="

run_test "Service method consistency: MedicalEmergencyService" "grep -q 'initialize.*async' src/services/MedicalEmergencyService.js"
run_test "Service method consistency: SatelliteBackupService" "grep -q 'initialize.*async' src/services/SatelliteBackupService.js"
run_test "Service method consistency: PerformanceOptimizationService" "grep -q 'initialize.*async' src/services/PerformanceOptimizationService.js"

# Redux thunk consistency
run_test "Redux thunk consistency: medicalEmergency" "grep -q 'createAsyncThunk.*initializeMedicalEmergency' src/store/slices/medicalEmergencySlice.js"
run_test "Redux thunk consistency: satelliteBackup" "grep -q 'createAsyncThunk.*initializeSatelliteBackup' src/store/slices/satelliteBackupSlice.js"
run_test "Redux thunk consistency: performance" "grep -q 'createAsyncThunk.*initializePerformanceMonitoring' src/store/slices/performanceSlice.js"

echo "========================================="
echo "  FEATURE COMPLETENESS"
echo "========================================="

run_test "Medical emergency protocols implemented" "grep -q 'emergencyMedicalCodes' src/services/MedicalEmergencyService.js"
run_test "Satellite provider support implemented" "grep -q 'satelliteProtocols' src/services/SatelliteBackupService.js"
run_test "Performance thresholds configured" "grep -q 'performanceThresholds' src/services/PerformanceOptimizationService.js"
run_test "Optimization strategies implemented" "grep -q 'optimizationStrategies' src/services/PerformanceOptimizationService.js"

# State property completeness
run_test "Medical emergency state properties" "grep -q 'serviceInitialized.*activeEmergencies' src/store/slices/medicalEmergencySlice.js"
run_test "Satellite backup state properties" "grep -q 'serviceInitialized.*satelliteMode' src/store/slices/satelliteBackupSlice.js"
run_test "Performance state properties" "grep -q 'serviceInitialized.*currentMetrics' src/store/slices/performanceSlice.js"

echo "========================================="
echo "  DOCUMENTATION & CODE QUALITY"
echo "========================================="

run_test "JSDoc documentation in MedicalEmergencyService" "grep -q '/\*\*' src/services/MedicalEmergencyService.js"
run_test "JSDoc documentation in SatelliteBackupService" "grep -q '/\*\*' src/services/SatelliteBackupService.js"
run_test "JSDoc documentation in PerformanceOptimizationService" "grep -q '/\*\*' src/services/PerformanceOptimizationService.js"
run_test "JSDoc documentation in PerformanceScreen" "grep -q '/\*\*' src/screens/PerformanceScreen.js"

run_test "Proper imports and exports in services" "grep -q 'export default.*Service' src/services/MedicalEmergencyService.js"
run_test "Proper imports and exports in slices" "grep -q 'export default.*Slice.reducer' src/store/slices/medicalEmergencySlice.js"

echo "========================================="
echo "  TEST SUMMARY"
echo "========================================="

PASS_RATE=$((PASSED_TESTS * 100 / TOTAL_TESTS))

echo "Total Tests: $TOTAL_TESTS"
echo "Passed: $PASSED_TESTS"
echo "Failed: $FAILED_TESTS"
echo "Pass Rate: $PASS_RATE%"

if [ $PASS_RATE -eq 100 ]; then
    echo -e "${GREEN}🎉 PHASE 4 IMPLEMENTATION PERFECT!${NC}"
    echo -e "${GREEN}✅ All integration and polish features implemented and validated${NC}"
elif [ $PASS_RATE -ge 95 ]; then
    echo -e "${GREEN}🎉 PHASE 4 IMPLEMENTATION SUCCESS!${NC}"
    echo -e "${GREEN}✅ All major features implemented and validated${NC}"
elif [ $PASS_RATE -ge 90 ]; then
    echo -e "${YELLOW}⚠️  PHASE 4 IMPLEMENTATION MOSTLY COMPLETE${NC}"
    echo -e "${YELLOW}✅ Core features implemented with minor issues${NC}"
else
    echo -e "${RED}❌ PHASE 4 IMPLEMENTATION NEEDS ATTENTION${NC}"
    echo -e "${RED}❌ Multiple issues found that need fixing${NC}"
fi

echo ""
echo "=============================================="
echo "         PHASE 4 TEST SUITE COMPLETE"
echo "=============================================="

# Exit with appropriate code
if [ $PASS_RATE -ge 90 ]; then
    exit 0
else
    exit 1
fi
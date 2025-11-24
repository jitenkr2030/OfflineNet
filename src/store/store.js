import { configureStore } from '@reduxjs/toolkit';
import userReducer from './slices/userSlice';
import messagesReducer from './slices/messagesSlice';
import meshReducer from './slices/meshSlice';
import emergencyReducer from './slices/emergencySlice';
import filesReducer from './slices/filesSlice';
import settingsReducer from './slices/settingsSlice';
import voiceCallReducer from './slices/voiceCallSlice';

// Phase 4: Integration & Polish
import medicalEmergencyReducer from './slices/medicalEmergencySlice';
import satelliteBackupReducer from './slices/satelliteBackupSlice';
import performanceReducer from './slices/performanceSlice';

export const store = configureStore({
  reducer: {
    user: userReducer,
    messages: messagesReducer,
    mesh: meshReducer,
    emergency: emergencyReducer,
    files: filesReducer,
    settings: settingsReducer,
    voiceCall: voiceCallReducer,
    // Phase 4: Integration & Polish
    medicalEmergency: medicalEmergencyReducer,
    satelliteBackup: satelliteBackupReducer,
    performance: performanceReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }),
  devTools: __DEV__,
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
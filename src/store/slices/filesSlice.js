import { createSlice } from '@reduxjs/toolkit';
import { v4 as uuidv4 } from 'uuid';

const filesSlice = createSlice({
  name: 'files',
  initialState: {
    transfers: [],
    activeTransfers: [],
    completedTransfers: [],
    failedTransfers: [],
    sharedFiles: [],
    receivedFiles: [],
    maxFileSize: 10 * 1024 * 1024, // 10MB
    supportedTypes: ['image', 'video', 'document', 'audio'],
    uploadProgress: {},
    downloadProgress: {},
    error: null,
  },
  reducers: {
    startFileTransfer: (state, action) => {
      const { transferId, filename, size, type, direction } = action.payload;
      
      const transfer = {
        id: transferId,
        filename,
        size,
        type,
        direction, // 'upload' or 'download'
        status: 'pending',
        progress: 0,
        createdAt: Date.now(),
        startedAt: null,
        completedAt: null,
        recipients: [],
        sender: null,
      };
      
      state.transfers.push(transfer);
      state.activeTransfers.push(transfer);
      
      if (direction === 'upload') {
        state.uploadProgress[transferId] = 0;
      } else {
        state.downloadProgress[transferId] = 0;
      }
    },
    updateTransferProgress: (state, action) => {
      const { transferId, progress } = action.payload;
      
      // Update in all arrays
      state.transfers.forEach(transfer => {
        if (transfer.id === transferId) {
          transfer.progress = progress;
        }
      });
      
      state.activeTransfers.forEach(transfer => {
        if (transfer.id === transferId) {
          transfer.progress = progress;
        }
      });
      
      // Update progress tracking
      if (state.uploadProgress.hasOwnProperty(transferId)) {
        state.uploadProgress[transferId] = progress;
      }
      if (state.downloadProgress.hasOwnProperty(transferId)) {
        state.downloadProgress[transferId] = progress;
      }
    },
    completeFileTransfer: (state, action) => {
      const { transferId, fileUri } = action.payload;
      
      // Find and update transfer
      const transfer = state.transfers.find(t => t.id === transferId);
      if (transfer) {
        transfer.status = 'completed';
        transfer.progress = 100;
        transfer.completedAt = Date.now();
        transfer.fileUri = fileUri;
      }
      
      // Move from active to completed
      state.activeTransfers = state.activeTransfers.filter(t => t.id !== transferId);
      state.completedTransfers.push(transfer);
      
      // Remove from progress tracking
      delete state.uploadProgress[transferId];
      delete state.downloadProgress[transferId];
      
      // Add to received files if it's a download
      if (transfer.direction === 'download') {
        state.receivedFiles.push({
          ...transfer,
          receivedAt: Date.now(),
        });
      }
    },
    failFileTransfer: (state, action) => {
      const { transferId, error } = action.payload;
      
      // Find and update transfer
      const transfer = state.transfers.find(t => t.id === transferId);
      if (transfer) {
        transfer.status = 'failed';
        transfer.error = error;
        transfer.completedAt = Date.now();
      }
      
      // Move from active to failed
      state.activeTransfers = state.activeTransfers.filter(t => t.id !== transferId);
      state.failedTransfers.push(transfer);
      
      // Remove from progress tracking
      delete state.uploadProgress[transferId];
      delete state.downloadProgress[transferId];
    },
    cancelFileTransfer: (state, action) => {
      const transferId = action.payload;
      
      // Remove from all arrays
      state.transfers = state.transfers.filter(t => t.id !== transferId);
      state.activeTransfers = state.activeTransfers.filter(t => t.id !== transferId);
      
      // Remove from progress tracking
      delete state.uploadProgress[transferId];
      delete state.downloadProgress[transferId];
    },
    addReceivedFile: (state, action) => {
      const file = action.payload;
      state.receivedFiles.push({
        ...file,
        receivedAt: Date.now(),
      });
    },
    addSharedFile: (state, action) => {
      const file = action.payload;
      state.sharedFiles.push({
        ...file,
        sharedAt: Date.now(),
      });
    },
    removeReceivedFile: (state, action) => {
      const fileId = action.payload;
      state.receivedFiles = state.receivedFiles.filter(f => f.id !== fileId);
    },
    removeSharedFile: (state, action) => {
      const fileId = action.payload;
      state.sharedFiles = state.sharedFiles.filter(f => f.id !== fileId);
    },
    clearAllTransfers: (state) => {
      state.transfers = [];
      state.activeTransfers = [];
      state.completedTransfers = [];
      state.failedTransfers = [];
      state.uploadProgress = {};
      state.downloadProgress = {};
    },
    clearOldTransfers: (state, action) => {
      const cutoffTime = Date.now() - (action.payload || 24 * 60 * 60 * 1000); // 24 hours default
      
      state.completedTransfers = state.completedTransfers.filter(t => 
        t.completedAt > cutoffTime
      );
      
      state.failedTransfers = state.failedTransfers.filter(t => 
        t.completedAt > cutoffTime
      );
    },
  },
});

export const {
  startFileTransfer,
  updateTransferProgress,
  completeFileTransfer,
  failFileTransfer,
  cancelFileTransfer,
  addReceivedFile,
  addSharedFile,
  removeReceivedFile,
  removeSharedFile,
  clearAllTransfers,
  clearOldTransfers,
} = filesSlice.actions;

export default filesSlice.reducer;
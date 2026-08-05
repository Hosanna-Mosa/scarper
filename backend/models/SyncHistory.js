const mongoose = require('mongoose');

const syncHistorySchema = new mongoose.Schema({
  provider: {
    type: String,
    enum: ['IMAP', 'Gmail OAuth', 'Outlook OAuth', 'SMTP'],
    default: 'IMAP'
  },
  status: {
    type: String,
    enum: ['SUCCESS', 'FAILED'],
    default: 'SUCCESS'
  },
  syncedCount: {
    type: Number,
    default: 0
  },
  errorDetails: {
    type: String,
    default: ''
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

module.exports = mongoose.model('SyncHistory', syncHistorySchema);

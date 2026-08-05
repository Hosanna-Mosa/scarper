const mongoose = require('mongoose');

const dealActivitySchema = new mongoose.Schema({
  dealId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Deal',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['CREATED', 'STAGE_CHANGE', 'TASK_ADDED', 'MEETING_SCHEDULED', 'NOTE_ADDED', 'STATUS_CHANGE'],
    required: true
  },
  description: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

module.exports = mongoose.model('DealActivity', dealActivitySchema);

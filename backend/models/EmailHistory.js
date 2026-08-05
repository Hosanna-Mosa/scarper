const mongoose = require('mongoose');

const emailHistorySchema = new mongoose.Schema({
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ScrapedLead',
    required: true
  },
  campaignId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EmailCampaign',
    default: null
  },
  messageId: {
    type: String,
    trim: true,
    default: null
  },
  direction: {
    type: String,
    enum: ['Sent', 'Received'],
    required: true
  },
  sender: {
    type: String,
    required: true,
    trim: true
  },
  recipient: {
    type: String,
    required: true,
    trim: true
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  body: {
    type: String,
    required: true
  },
  sentAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

emailHistorySchema.index({ leadId: 1 });
emailHistorySchema.index({ messageId: 1 });

module.exports = mongoose.model('EmailHistory', emailHistorySchema);

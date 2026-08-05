const mongoose = require('mongoose');

const campaignExecutionLogSchema = new mongoose.Schema({
  campaignId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EmailCampaign',
    required: true,
    index: true
  },
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ScrapedLead',
    required: true,
    index: true
  },
  recipientEmail: {
    type: String,
    required: true
  },
  stepNumber: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['sent', 'failed', 'retrying', 'stopped'],
    required: true,
    index: true
  },
  durationMs: {
    type: Number,
    default: 0
  },
  retries: {
    type: Number,
    default: 0
  },
  smtpResponse: {
    type: String,
    default: ''
  },
  errorDetails: {
    type: String,
    default: ''
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
}, { timestamps: true });

module.exports = mongoose.model('CampaignExecutionLog', campaignExecutionLogSchema);

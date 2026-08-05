const mongoose = require('mongoose');

const campaignQueueSchema = new mongoose.Schema({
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
  stepId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  stepNumber: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['queued', 'waiting', 'processing', 'sending', 'sent', 'failed', 'cancelled', 'retrying'],
    default: 'queued',
    index: true
  },
  scheduledFor: {
    type: Date,
    default: Date.now,
    index: true
  },
  recipientEmail: {
    type: String,
    required: true
  },
  subject: {
    type: String,
    required: true
  },
  body: {
    type: String,
    required: true
  },
  retriesCount: {
    type: Number,
    default: 0
  },
  lastError: {
    type: String,
    default: ''
  },
  lockedAt: {
    type: Date,
    default: null
  },
  lockToken: {
    type: String,
    default: null
  }
}, { timestamps: true });

campaignQueueSchema.index({ status: 1, scheduledFor: 1 });
campaignQueueSchema.index({ campaignId: 1, leadId: 1, stepNumber: 1 }, { unique: true });

module.exports = mongoose.model('CampaignQueue', campaignQueueSchema);

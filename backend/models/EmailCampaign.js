const mongoose = require('mongoose');

const campaignStepSchema = new mongoose.Schema({
  stepNumber: { type: Number, required: true },
  subject: { type: String, required: true, trim: true },
  body: { type: String, required: true },
  isAiGenerated: { type: Boolean, default: false },
  attachments: [{ filename: String, path: String }],
  delayMinutes: { type: Number, default: 0 },
  conditions: { type: Object, default: {} }
}, { _id: true });

const emailCampaignSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['DRAFT', 'SCHEDULED', 'RUNNING', 'PAUSED', 'COMPLETED', 'FAILED', 'CANCELLED'],
    default: 'DRAFT'
  },
  schedule: {
    mode: { type: String, enum: ['IMMEDIATE', 'SCHEDULED', 'BUSINESS_HOURS'], default: 'IMMEDIATE' },
    scheduledAt: { type: Date },
    recurrence: { type: String, enum: ['NONE', 'DAILY', 'WEEKLY', 'MONTHLY'], default: 'NONE' },
    timezone: { type: String, default: 'UTC' }
  },
  businessHours: {
    enabled: { type: Boolean, default: false },
    days: { type: [Number], default: [1, 2, 3, 4, 5] }, // 1 = Monday, 5 = Friday
    startHour: { type: String, default: '09:00' },
    endHour: { type: String, default: '18:00' },
    timezone: { type: String, default: 'UTC' }
  },
  rateLimit: {
    emailsPerSec: { type: Number, default: 1 },
    emailsPerMin: { type: Number, default: 5 },
    emailsPerHour: { type: Number, default: 100 }
  },
  retryPolicy: {
    maxRetries: { type: Number, default: 3 },
    retryDelayMinutes: { type: Number, default: 10 },
    retryOn: { type: [String], default: ['SMTP_TIMEOUT', 'TEMPORARY_FAILURE', 'NETWORK_ERROR'] }
  },
  stopConditions: {
    stopOnReply: { type: Boolean, default: true },
    stopOnBounce: { type: Boolean, default: true },
    stopOnManualCancel: { type: Boolean, default: true },
    stopOnWon: { type: Boolean, default: true },
    stopOnLost: { type: Boolean, default: true },
    stopOnUnsubscribe: { type: Boolean, default: true }
  },
  steps: [campaignStepSchema],
  
  // Analytics & Stats Counters
  leadsCount: { type: Number, default: 0 },
  queuedCount: { type: Number, default: 0 },
  sentCount: { type: Number, default: 0 },
  failedCount: { type: Number, default: 0 },
  retryCount: { type: Number, default: 0 },
  repliedCount: { type: Number, default: 0 },
  bouncedCount: { type: Number, default: 0 },
  lastRunAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('EmailCampaign', emailCampaignSchema);

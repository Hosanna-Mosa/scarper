const mongoose = require('mongoose');

const dealSchema = new mongoose.Schema({
  dealName: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ScrapedLead',
    default: null,
    index: true
  },
  company: {
    type: String,
    required: true,
    trim: true
  },
  contactName: {
    type: String,
    default: ''
  },
  contactEmail: {
    type: String,
    lowercase: true,
    trim: true
  },
  value: {
    type: Number,
    required: true,
    default: 0
  },
  currency: {
    type: String,
    default: 'INR'
  },
  probability: {
    type: Number,
    default: 50
  },
  expectedCloseDate: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  },
  owner: {
    type: String,
    default: 'Sales Team'
  },
  pipelineId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pipeline',
    required: true,
    index: true
  },
  stageName: {
    type: String,
    required: true,
    default: 'New Lead',
    index: true
  },
  status: {
    type: String,
    enum: ['OPEN', 'WON', 'LOST'],
    default: 'OPEN',
    index: true
  },
  tags: {
    type: [String],
    default: []
  },
  notes: {
    type: String,
    default: ''
  },
  aiOpportunityScore: {
    type: String,
    enum: ['HOT', 'WARM', 'COLD'],
    default: 'WARM',
    index: true
  },
  aiNextBestAction: {
    type: String,
    default: 'Follow-up with prospect'
  }
}, { timestamps: true });

module.exports = mongoose.model('Deal', dealSchema);

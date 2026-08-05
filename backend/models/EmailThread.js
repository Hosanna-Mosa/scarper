const mongoose = require('mongoose');

const emailThreadSchema = new mongoose.Schema({
  subject: {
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
  campaignId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EmailCampaign',
    default: null,
    index: true
  },
  folder: {
    type: String,
    enum: ['Inbox', 'Sent', 'Drafts', 'Scheduled', 'Spam', 'Trash', 'Archived'],
    default: 'Inbox',
    index: true
  },
  unreadCount: {
    type: Number,
    default: 1
  },
  lastMessageAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  snippet: {
    type: String,
    default: ''
  },
  aiClassification: {
    type: String,
    enum: [
      'Interested', 'Meeting Requested', 'Need More Information', 
      'Not Interested', 'Already Using Another Product', 'Wrong Contact', 
      'Spam', 'Out Of Office', 'Bounce', 'Unsubscribe', 'General'
    ],
    default: 'General',
    index: true
  },
  sentiment: {
    type: String,
    enum: ['Positive', 'Neutral', 'Negative'],
    default: 'Neutral',
    index: true
  },
  aiSummary: {
    type: String,
    default: ''
  },
  aiConfidence: {
    type: Number,
    default: 0.95
  }
}, { timestamps: true });

module.exports = mongoose.model('EmailThread', emailThreadSchema);

const mongoose = require('mongoose');

const followUpSequenceSchema = new mongoose.Schema({
  campaignId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EmailCampaign',
    required: true
  },
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ScrapedLead',
    required: true
  },
  currentStep: {
    type: Number,
    default: 0
  },
  nextSendAt: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Sent', 'ActiveWait', 'Replied', 'Stopped', 'Failed'],
    default: 'Pending'
  },
  history: [{
    step: {
      type: Number,
      required: true
    },
    sentAt: {
      type: Date,
      default: Date.now
    },
    emailHistoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmailHistory'
    }
  }]
}, { timestamps: true });

// Prevent duplicate sequences for the same lead in a single campaign
followUpSequenceSchema.index({ campaignId: 1, leadId: 1 }, { unique: true });
followUpSequenceSchema.index({ nextSendAt: 1, status: 1 });

module.exports = mongoose.model('FollowUpSequence', followUpSequenceSchema);

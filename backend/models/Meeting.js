const mongoose = require('mongoose');

const meetingSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  dealId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Deal',
    default: null,
    index: true
  },
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ScrapedLead',
    default: null
  },
  date: {
    type: String,
    required: true
  },
  time: {
    type: String,
    required: true
  },
  duration: {
    type: String,
    default: '30 mins'
  },
  participants: {
    type: [String],
    default: []
  },
  meetingLink: {
    type: String,
    default: 'https://meet.google.com/abc-defg-hij'
  },
  notes: {
    type: String,
    default: ''
  },
  outcome: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['SCHEDULED', 'COMPLETED', 'CANCELLED'],
    default: 'SCHEDULED'
  }
}, { timestamps: true });

module.exports = mongoose.model('Meeting', meetingSchema);

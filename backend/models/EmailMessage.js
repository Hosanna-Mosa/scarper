const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
  filename: { type: String, required: true },
  contentType: { type: String, default: 'application/octet-stream' },
  size: { type: Number, default: 0 },
  url: { type: String, default: '' }
}, { _id: true });

const suggestedReplySchema = new mongoose.Schema({
  label: { type: String, required: true },
  body: { type: String, required: true }
}, { _id: true });

const emailMessageSchema = new mongoose.Schema({
  threadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EmailThread',
    required: true,
    index: true
  },
  senderEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },
  senderName: {
    type: String,
    default: ''
  },
  recipientEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  subject: {
    type: String,
    required: true
  },
  bodyHtml: {
    type: String,
    default: ''
  },
  bodyText: {
    type: String,
    required: true
  },
  direction: {
    type: String,
    enum: ['INBOUND', 'OUTBOUND'],
    required: true,
    index: true
  },
  attachments: [attachmentSchema],
  aiClassification: {
    type: String,
    default: 'General'
  },
  sentiment: {
    type: String,
    enum: ['Positive', 'Neutral', 'Negative'],
    default: 'Neutral'
  },
  aiConfidence: {
    type: Number,
    default: 0.95
  },
  suggestedReplies: [suggestedReplySchema],
  messageId: {
    type: String,
    unique: true,
    sparse: true
  }
}, { timestamps: true });

module.exports = mongoose.model('EmailMessage', emailMessageSchema);

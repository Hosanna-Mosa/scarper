const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  inboxCredentials: {
    smtpHost: { type: String, trim: true },
    smtpPort: { type: Number },
    smtpUser: { type: String, trim: true },
    smtpPassEnc: { type: String }, // Encrypted SMTP password
    imapHost: { type: String, trim: true },
    imapPort: { type: Number }
  },
  aiModelPreference: {
    type: String,
    default: 'gemini-1.5-flash'
  },
  defaultAutoScrapeAudit: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

// Optimize lookups
settingsSchema.index({ userId: 1 });

module.exports = mongoose.model('Settings', settingsSchema);

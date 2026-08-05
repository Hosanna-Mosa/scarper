const mongoose = require('mongoose');

const leadScoreSchema = new mongoose.Schema({
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ScrapedLead',
    required: true,
    unique: true
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  priority: {
    type: String,
    enum: ['High', 'Medium', 'Low'],
    required: true
  },
  painPoints: [String],
  valueProposition: {
    type: String,
    trim: true
  },
  recommendedStrategy: {
    type: String,
    trim: true
  },
  emailContext: {
    subjectDraft: String,
    personalMessage: String
  },
  learningFeedback: {
    type: String,
    trim: true
  }
}, { timestamps: true });

// Indexing on leadId and priority
leadScoreSchema.index({ leadId: 1 });
leadScoreSchema.index({ priority: 1 });

module.exports = mongoose.model('LeadScore', leadScoreSchema);

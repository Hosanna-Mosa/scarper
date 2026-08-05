const mongoose = require('mongoose');

const envSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
  },
  envName: {
    type: String,
    required: true,
    default: 'default',
    trim: true,
  },
  key: {
    type: String,
    required: true,
    trim: true,
  },
  value: {
    type: String,
    required: true, // Encrypted value
  },
}, { timestamps: true });

// Optimize lookups and upserts, preventing key duplication within a project environment
envSchema.index({ projectId: 1, key: 1, envName: 1 }, { unique: true });

module.exports = mongoose.model('Env', envSchema);

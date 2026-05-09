const mongoose = require('mongoose');

const envSchema = new mongoose.Schema({
  projectId: {
    type: String,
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

module.exports = mongoose.model('Env', envSchema);

const mongoose = require('mongoose');

const stageSchema = new mongoose.Schema({
  name: { type: String, required: true },
  order: { type: Number, required: true },
  probability: { type: Number, default: 50 } // percentage 0 - 100
}, { _id: true });

const pipelineSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    unique: true
  },
  isDefault: {
    type: Boolean,
    default: false
  },
  stages: [stageSchema]
}, { timestamps: true });

module.exports = mongoose.model('Pipeline', pipelineSchema);

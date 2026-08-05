const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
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
  type: {
    type: String,
    enum: ['Call', 'Meeting', 'Email', 'Reminder', 'Follow-up'],
    default: 'Follow-up'
  },
  priority: {
    type: String,
    enum: ['High', 'Medium', 'Low'],
    default: 'Medium'
  },
  status: {
    type: String,
    enum: ['PENDING', 'COMPLETED'],
    default: 'PENDING',
    index: true
  },
  dueDate: {
    type: Date,
    default: Date.now
  },
  assignedTo: {
    type: String,
    default: 'Sales Team'
  }
}, { timestamps: true });

module.exports = mongoose.model('Task', taskSchema);

const mongoose = require('mongoose');

const ExecutionLogSchema = new mongoose.Schema({
    stepId: { type: String, required: true },
    stepType: { type: String, required: true },
    executedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['success', 'failed', 'skipped', 'waiting'], default: 'success' },
    message: { type: String, default: '' },
    emailLogId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmailDeliveryLog', default: null }
}, { _id: false });

const AutomationExecutionSchema = new mongoose.Schema({
    sequenceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EmailSequence',
        required: true
    },
    leadId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ScrapedLead',
        required: true
    },
    currentStepIndex: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['running', 'paused', 'completed', 'failed', 'stopped'],
        default: 'running'
    },
    stopReason: {
        type: String,
        default: ''
    },
    nextExecutionAt: {
        type: Date,
        default: Date.now
    },
    executionLogs: [ExecutionLogSchema],
    startedAt: {
        type: Date,
        default: Date.now
    },
    completedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('AutomationExecution', AutomationExecutionSchema);

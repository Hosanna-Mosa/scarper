const mongoose = require('mongoose');

const timelineItemSchema = new mongoose.Schema({
    stepName: { type: String, required: true },
    stepType: { type: String, default: 'LOG' },
    status: { type: String, enum: ['running', 'completed', 'failed', 'skipped'], default: 'completed' },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date, default: Date.now },
    durationMs: { type: Number, default: 0 },
    output: { type: mongoose.Schema.Types.Mixed, default: null },
    error: { type: String, default: null }
}, { _id: true });

const WorkflowExecutionSchema = new mongoose.Schema({
    executionId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    workflowId: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true
    },
    workflowName: {
        type: String,
        default: 'CRM Workflow Engine'
    },
    leadId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ScrapedLead',
        default: null,
        index: true
    },
    event: {
        type: String,
        required: true,
        index: true
    },
    status: {
        type: String,
        enum: ['pending', 'running', 'completed', 'success', 'failed', 'cancelled'],
        default: 'running',
        index: true
    },
    currentStep: {
        type: String,
        default: 'Initialization'
    },
    startedAt: {
        type: Date,
        default: Date.now
    },
    finishedAt: {
        type: Date,
        default: null
    },
    durationMs: {
        type: Number,
        default: 0
    },
    retryCount: {
        type: Number,
        default: 0
    },
    outputs: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    errorDetails: {
        type: String,
        default: ''
    },
    timeline: [timelineItemSchema],
    executionTimeline: [timelineItemSchema]
}, {
    timestamps: true
});

module.exports = mongoose.model('WorkflowExecution', WorkflowExecutionSchema);

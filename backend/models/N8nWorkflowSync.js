const mongoose = require('mongoose');

const N8nWorkflowSyncSchema = new mongoose.Schema({
    sequenceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EmailSequence',
        default: null
    },
    n8nWorkflowId: {
        type: String,
        default: ''
    },
    workflowName: {
        type: String,
        required: true
    },
    crmVersion: {
        type: Number,
        default: 1
    },
    n8nVersion: {
        type: Number,
        default: 1
    },
    status: {
        type: String,
        enum: ['synced', 'outdated', 'failed', 'disabled'],
        default: 'synced'
    },
    webhookUrl: {
        type: String,
        default: ''
    },
    webhookSecret: {
        type: String,
        default: ''
    },
    healthStatus: {
        type: String,
        enum: ['healthy', 'warning', 'failed', 'outdated', 'disconnected'],
        default: 'healthy'
    },
    lastSyncAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('N8nWorkflowSync', N8nWorkflowSyncSchema);

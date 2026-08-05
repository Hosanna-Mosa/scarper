const mongoose = require('mongoose');

const WorkflowMappingSchema = new mongoose.Schema({
    crmTemplateKey: {
        type: String,
        required: true,
        default: 'custom'
    },
    n8nWorkflowId: {
        type: String,
        required: true
    },
    workflowName: {
        type: String,
        required: true
    },
    category: {
        type: String,
        default: 'General'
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
        enum: ['active', 'paused', 'disabled', 'error'],
        default: 'active'
    },
    healthStatus: {
        type: String,
        enum: ['healthy', 'warning', 'disconnected', 'failed', 'out_of_sync'],
        default: 'healthy'
    },
    webhookUrl: {
        type: String,
        default: ''
    },
    executionCount: {
        type: Number,
        default: 0
    },
    nodesJson: {
        type: mongoose.Schema.Types.Mixed,
        default: []
    },
    lastSync: {
        type: Date,
        default: Date.now
    },
    createdBy: {
        type: String,
        default: 'system_admin'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('WorkflowMapping', WorkflowMappingSchema);

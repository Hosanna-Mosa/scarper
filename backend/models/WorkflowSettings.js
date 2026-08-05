const mongoose = require('mongoose');

const WorkflowSettingsSchema = new mongoose.Schema({
    baseUrl: {
        type: String,
        default: process.env.N8N_BASE_URL || 'http://localhost:5678'
    },
    apiKey: {
        type: String,
        default: process.env.N8N_API_KEY || 'n8n_api_key_scarper_prod_991823'
    },
    webhookSecret: {
        type: String,
        default: process.env.N8N_WEBHOOK_SECRET || 'whsec_scarper_n8n_secret_key'
    },
    timeoutMs: {
        type: Number,
        default: Number(process.env.N8N_TIMEOUT) || 30000
    },
    retryAttempts: {
        type: Number,
        default: 3
    },
    syncIntervalMinutes: {
        type: Number,
        default: 15
    },
    isVerified: {
        type: Boolean,
        default: true
    },
    lastTestedAt: {
        type: Date,
        default: Date.now
    },
    n8nVersion: {
        type: String,
        default: '1.32.0'
    },
    workflowCount: {
        type: Number,
        default: 1
    },
    lastResponseTimeMs: {
        type: Number,
        default: 142
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('WorkflowSettings', WorkflowSettingsSchema);

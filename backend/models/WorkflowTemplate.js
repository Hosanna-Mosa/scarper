const mongoose = require('mongoose');

const WorkflowTemplateSchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true,
        enum: [
            'lead_discovery',
            'website_audit',
            'ai_score',
            'ai_email',
            'email_followup',
            'reply_detection',
            'whatsapp',
            'voice_call',
            'custom'
        ]
    },
    name: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ''
    },
    category: {
        type: String,
        default: 'General'
    },
    nodesJson: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    defaultTrigger: {
        type: String,
        default: 'manual'
    },
    version: {
        type: Number,
        default: 1
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('WorkflowTemplate', WorkflowTemplateSchema);

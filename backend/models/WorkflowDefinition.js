const mongoose = require('mongoose');

const stepSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    stepType: {
        type: String,
        enum: [
            'EMAIL_DISCOVERY',
            'WEBSITE_AUDIT',
            'AI_SCORE',
            'GENERATE_AI_EMAIL',
            'CREATE_CAMPAIGN',
            'QUEUE_SMTP',
            'PUBLISH_EVENT',
            'LOG'
        ],
        required: true
    },
    config: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    enabled: {
        type: Boolean,
        default: true
    }
}, { _id: true });

const workflowDefinitionSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        default: ''
    },
    triggerEvent: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    enabled: {
        type: Boolean,
        default: true,
        index: true
    },
    steps: [stepSchema]
}, {
    timestamps: true
});

module.exports = mongoose.model('WorkflowDefinition', workflowDefinitionSchema);

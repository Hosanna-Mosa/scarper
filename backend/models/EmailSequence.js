const mongoose = require('mongoose');

const StepSchema = new mongoose.Schema({
    id: { type: String, required: true },
    type: { 
        type: String, 
        enum: ['start', 'send_email', 'wait', 'condition', 'follow_up', 'end'], 
        required: true 
    },
    config: {
        templateId: { type: mongoose.Schema.Types.ObjectId, ref: 'AiEmailTemplate', default: null },
        subjectPattern: { type: String, default: '' },
        bodyPattern: { type: String, default: '' },
        delayAmount: { type: Number, default: 1 },
        delayUnit: { type: String, enum: ['minutes', 'hours', 'days', 'weeks', 'business_days'], default: 'days' },
        conditionField: { type: String, default: '' },
        conditionOperator: { type: String, default: 'equals' },
        conditionValue: { type: String, default: '' }
    }
}, { _id: false });

const EmailSequenceSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['active', 'paused', 'completed', 'draft'],
        default: 'active'
    },
    triggerRule: {
        type: String,
        enum: ['lead_imported', 'lead_qualified', 'ai_score_generated', 'audit_completed', 'manual_start', 'campaign_started'],
        default: 'manual_start'
    },
    stopRules: [{
        type: String,
        enum: ['lead_replied', 'lead_converted', 'lead_unsubscribed', 'max_attempts_reached', 'manual_stop']
    }],
    maxAttempts: {
        type: Number,
        default: 3
    },
    steps: [StepSchema],
    category: {
        type: String,
        default: 'Cold Outreach'
    },
    enrolledCount: {
        type: Number,
        default: 0
    },
    completedCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('EmailSequence', EmailSequenceSchema);

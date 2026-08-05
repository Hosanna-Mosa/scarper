const mongoose = require('mongoose');

const EmailDeliveryLogSchema = new mongoose.Schema({
    draftId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EmailOutreachDraft',
        default: null
    },
    leadId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ScrapedLead',
        default: null
    },
    campaignId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EmailCampaign',
        default: null
    },
    recipientEmail: {
        type: String,
        required: true
    },
    recipientName: {
        type: String,
        default: ''
    },
    subject: {
        type: String,
        required: true
    },
    body: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['queued', 'sending', 'delivered', 'failed', 'cancelled', 'retrying'],
        default: 'queued'
    },
    smtpResponse: {
        type: String,
        default: ''
    },
    messageId: {
        type: String,
        default: ''
    },
    provider: {
        type: String,
        default: 'SMTP (Nodemailer)'
    },
    errorMessage: {
        type: String,
        default: ''
    },
    retryCount: {
        type: Number,
        default: 0
    },
    maxRetries: {
        type: Number,
        default: 3
    },
    sentAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('EmailDeliveryLog', EmailDeliveryLogSchema);

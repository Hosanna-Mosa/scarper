const mongoose = require('mongoose');

const EmailOutreachDraftSchema = new mongoose.Schema({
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
    subject: {
        type: String,
        required: true
    },
    body: {
        type: String,
        required: true
    },
    recipientEmail: {
        type: String,
        default: ''
    },
    recipientName: {
        type: String,
        default: ''
    },
    businessName: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['draft', 'ready', 'scheduled', 'archived'],
        default: 'draft'
    },
    labels: [{
        type: String
    }],
    mergedVariables: {
        business_name: String,
        owner_name: String,
        category: String,
        city: String,
        website: String,
        offer: String,
        cta: String
    },
    templateUsed: {
        type: String,
        default: 'Custom'
    },
    version: {
        type: Number,
        default: 1
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('EmailOutreachDraft', EmailOutreachDraftSchema);

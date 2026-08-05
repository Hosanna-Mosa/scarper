const mongoose = require('mongoose');

const AiEmailDraftSchema = new mongoose.Schema({
    leadId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ScrapedLead',
        required: true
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
    tone: {
        type: String,
        enum: ['Professional', 'Friendly', 'Cold Outreach', 'Warm Follow-up', 'Consultation', 'Sales', 'Promotional'],
        default: 'Cold Outreach'
    },
    length: {
        type: String,
        enum: ['Short', 'Medium', 'Long'],
        default: 'Medium'
    },
    language: {
        type: String,
        enum: ['English', 'Spanish', 'French', 'German', 'Hindi', 'Telugu'],
        default: 'English'
    },
    provider: {
        type: String,
        default: 'Google Gemini'
    },
    model: {
        type: String,
        default: 'gemini-2.0-flash'
    },
    temperature: {
        type: Number,
        default: 0.7
    },
    promptUsed: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['draft', 'favorite', 'archived'],
        default: 'draft'
    },
    targetAudience: {
        type: String,
        default: ''
    },
    offer: {
        type: String,
        default: ''
    },
    cta: {
        type: String,
        default: ''
    },
    metadata: {
        businessName: String,
        category: String,
        website: String,
        city: String,
        auditScore: Number,
        aiScore: Number
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('AiEmailDraft', AiEmailDraftSchema);

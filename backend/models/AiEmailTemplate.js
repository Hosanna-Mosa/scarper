const mongoose = require('mongoose');

const AiEmailTemplateSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    category: {
        type: String,
        enum: ['Cold Outreach', 'SEO', 'Website Development', 'Automation', 'Consultation', 'Custom'],
        default: 'Cold Outreach'
    },
    // Pattern 1: Business HAS a website
    hasWebsiteSubject: {
        type: String,
        default: 'Website audit & client acquisition strategy for {{business_name}}?'
    },
    hasWebsiteBody: {
        type: String,
        default: 'Hi,\n\nI was reviewing {{category}} providers in {{city}} and conducted a digital health audit for {{business_name}}.\n\nWebsite Health Score: {{health_score}} / 100\n\nIssues Found:\n{{issues_list}}\n\nThese issues directly impact your online conversion and search ranking. We have already prepared the exact fixes to resolve these technical gaps.\n\nWould you be open to a quick 10-minute demo call this week to review the solution?'
    },
    // Pattern 2: Business HAS NO website
    noWebsiteSubject: {
        type: String,
        default: 'Client acquisition & website prototype for {{business_name}}?'
    },
    noWebsiteBody: {
        type: String,
        default: 'Hi,\n\nI was reviewing {{category}} providers in {{city}} and noticed {{business_name}}. You already have {{reviews_count}} Google reviews with a {{rating}}★ rating, but without a dedicated website, potential clients cannot book online directly.\n\nWe have already built a prototype website tailored for {{business_name}}.\n\nWould you like to review the live prototype link or schedule a 10-minute demo call?'
    },
    // Fallback single patterns for backwards compatibility
    subjectPattern: {
        type: String
    },
    bodyPattern: {
        type: String
    },
    tone: {
        type: String,
        default: 'Professional'
    },
    variables: [{
        type: String
    }],
    isFavorite: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('AiEmailTemplate', AiEmailTemplateSchema);

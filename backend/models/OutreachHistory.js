const mongoose = require('mongoose');

const OutreachHistorySchema = new mongoose.Schema({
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
    action: {
        type: String,
        required: true // e.g. 'CREATED', 'VARIABLE_MERGE', 'STATUS_CHANGE', 'BULK_PREPARED', 'DELETED'
    },
    templateUsed: {
        type: String,
        default: ''
    },
    details: {
        type: String,
        default: ''
    },
    performedBy: {
        type: String,
        default: 'System Admin'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('OutreachHistory', OutreachHistorySchema);

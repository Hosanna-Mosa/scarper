const mongoose = require('mongoose');

const smtpConfigSchema = new mongoose.Schema({
    fromName: {
        type: String,
        required: true,
        default: 'Triozen LeadHarvest'
    },
    smtpUser: {
        type: String,
        required: true,
        trim: true,
        unique: true
    },
    smtpPass: {
        type: String,
        required: true
    },
    smtpHost: {
        type: String,
        default: 'smtp.gmail.com'
    },
    smtpPort: {
        type: Number,
        default: 465
    },
    smtpSecure: {
        type: Boolean,
        default: true
    },
    maxPerDay: {
        type: Number,
        default: 500 // Gmail Standard SMTP Daily Limit
    },
    sentToday: {
        type: Number,
        default: 0
    },
    lastResetDate: {
        type: String,
        default: () => new Date().toISOString().split('T')[0]
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('SmtpConfig', smtpConfigSchema);

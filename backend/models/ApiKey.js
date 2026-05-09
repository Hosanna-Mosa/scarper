const mongoose = require('mongoose');

const ApiKeySchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    service: {
        type: String,
        enum: ['Apify'],
        default: 'Apify'
    },
    isExhausted: {
        type: Boolean,
        default: false
    },
    lastUsed: {
        type: Date,
        default: Date.now
    },
    label: String
}, {
    timestamps: true
});

module.exports = mongoose.model('ApiKey', ApiKeySchema);

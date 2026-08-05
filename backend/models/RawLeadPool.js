const mongoose = require('mongoose');

const rawLeadPoolSchema = new mongoose.Schema({
    jobId: {
        type: String,
        required: true,
        index: true
    },
    source: {
        type: String,
        default: 'GoogleMaps'
    },
    businessName: {
        type: String,
        required: true,
        trim: true
    },
    city: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    phone: {
        type: String,
        default: null
    },
    website: {
        type: String,
        default: null
    },
    hasWebsite: {
        type: Boolean,
        default: false
    },
    email: {
        type: String,
        default: null
    },
    address: {
        type: String,
        default: null
    },
    rating: {
        type: String,
        default: null
    },
    reviewsCount: {
        type: Number,
        default: 0
    },
    categoryName: {
        type: String,
        default: null
    },
    gmapsUrl: {
        type: String,
        default: null
    },
    dedupeKey: {
        type: String,
        index: true,
        default: null
    },
    status: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'duplicate', 'dead_letter'],
        default: 'pending',
        index: true
    },
    attempts: {
        type: Number,
        default: 0
    },
    lockedAt: {
        type: Date,
        default: null
    },
    processedAt: {
        type: Date,
        default: null
    },
    lastError: {
        type: String,
        default: null
    }
}, {
    timestamps: true
});

// Index for high-performance 24/7 worker queue polling
rawLeadPoolSchema.index({ status: 1, createdAt: 1 });
rawLeadPoolSchema.index({ jobId: 1, businessName: 1, phone: 1 });

module.exports = mongoose.model('RawLeadPool', rawLeadPoolSchema);

const mongoose = require('mongoose');

const ScrapedLeadSchema = new mongoose.Schema({
    source: {
        type: String,
        enum: ['JustDial', 'GoogleMaps'],
        required: true
    },
    jobId: {
        type: String,
        required: true
    },
    businessName: {
        type: String,
        required: true,
        trim: true
    },
    phone: {
        type: String,
        trim: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true
    },
    website: String,
    hasWebsite: {
        type: Boolean,
        default: false
    },
    address: String,
    rating: String,
    category: String,
    sourceQuery: String,
    sourceUrl: String,
    // Google Maps specific fields
    city: String,
    postalCode: String,
    totalScore: Number,
    reviewsCount: Number,
    latitude: Number,
    longitude: Number,
    openingHours: String,
    permanentlyClosed: Boolean,
    temporarilyClosed: Boolean,
    scrapedAt: {
        type: Date,
        default: Date.now
    },
    // CRM & Telemarketing Fields
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    status: {
        type: String,
        enum: ['New', 'Interested', 'Follow-up', 'Not Interested', 'Call Back', 'Rejected', 'Remind Me', 'Already has Website'],
        default: 'New'
    },
    reminders: [{
        time: Date,
        note: String,
        isCompleted: { type: Boolean, default: false },
        isSeen: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now }
    }],
    isInterestedSeenByAdmin: { type: Boolean, default: false },
    isFollowUpSeen: { type: Boolean, default: true },
    notes: String,
    lastCalledAt: Date,
    batchId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'LeadBatch',
        default: null
    }
}, {
    timestamps: true
});

// Compound index to avoid duplicates within the same job or globally if desired
ScrapedLeadSchema.index({ businessName: 1, phone: 1 }, { unique: false });

module.exports = mongoose.model('ScrapedLead', ScrapedLeadSchema);

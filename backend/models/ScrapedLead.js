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
    dedupeKey: {
        type: String,
        index: true,
        default: null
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
        enum: [
            'NEW', 'QUALIFIED', 'CONTACTED', 'INTERESTED', 'NOT_INTERESTED', 'FOLLOW_UP', 
            'CALL_BACK', 'REJECTED', 'REMIND_ME', 'ALREADY_HAS_WEBSITE',
            'MEETING_BOOKED', 'PROPOSAL_SENT', 'CLIENT', 'LOST',
            'PROCESSED', 'NO_EMAIL', 'NO_EMAIL_LEAD', 'new', 'no_email', 'no_email_lead', 'processed', 'pending', 'processing', 'new_unprocessed'
        ],
        set: function(val) {
            if (!val) return 'NEW';
            const normalized = val.trim().toUpperCase().replace(/[\s-]+/g, '_');
            const aliasMap = {
                'NEW': 'NEW',
                'INTERESTED': 'INTERESTED',
                'FOLLOW_UP': 'FOLLOW_UP',
                'NOT_INTERESTED': 'NOT_INTERESTED',
                'CALL_BACK': 'CALL_BACK',
                'REJECTED': 'REJECTED',
                'REMIND_ME': 'REMIND_ME',
                'ALREADY_HAS_WEBSITE': 'ALREADY_HAS_WEBSITE',
                'QUALIFIED': 'QUALIFIED',
                'CONTACTED': 'CONTACTED',
                'MEETING_BOOKED': 'MEETING_BOOKED',
                'PROPOSAL_SENT': 'PROPOSAL_SENT',
                'CLIENT': 'CLIENT',
                'LOST': 'LOST',
                'NO_EMAIL': 'NO_EMAIL_LEAD',
                'NO_EMAIL_LEAD': 'NO_EMAIL_LEAD',
                'PROCESSED': 'PROCESSED',
                'PENDING': 'PENDING',
                'PROCESSING': 'PROCESSING'
            };
            return aliasMap[normalized] || val;
        },
        default: 'NEW'
    },
    tags: {
        type: [String],
        default: []
    },
    notesList: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        message: {
            type: String,
            required: true
        },
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    priority: {
        type: String,
        enum: ['High', 'Medium', 'Low'],
        default: null
    },
    auditStatus: {
        type: String,
        enum: ['Pending', 'Auditing', 'Completed', 'Failed'],
        default: 'Pending'
    },
    scoringStatus: {
        type: String,
        enum: ['Pending', 'Scored', 'Failed'],
        default: 'Pending'
    },
    emailStatus: {
        type: String,
        enum: ['Not Contacted', 'Contacted', 'Bounced', 'Replied'],
        default: 'Not Contacted'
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
    },
    isImported: {
        type: Boolean,
        default: true
    },
    // Email Discovery Engine fields
    emailSource: {
        type: String,
        enum: ['GOOGLE_MAPS', 'WEBSITE', 'MANUAL'],
        default: 'GOOGLE_MAPS'
    },
    emailDiscoveryStatus: {
        type: String,
        enum: ['PENDING', 'DISCOVERING', 'FOUND', 'NOT_FOUND', 'FAILED'],
        default: 'PENDING'
    },
    emailDiscoveredAt: Date,
    emailDiscoveryAttempts: {
        type: Number,
        default: 0
    },
    // Drip Follow-Up Sequence & 6-Month Re-Engagement Fields
    followupStage: {
        type: Number,
        default: 0 // 0 = initial sent, 1 = follow-up 1, 2 = follow-up 2, 3 = follow-up 3
    },
    lastFollowupAt: Date,
    nextFollowupAt: Date,
    hasReplied: {
        type: Boolean,
        default: false
    },
    is6MonthPool: {
        type: Boolean,
        default: false
    },
    next6MonthRetryAt: Date,
    emailDiscoveryDuration: {
        type: Number,
        default: 0
    },
    emailDiscoverySourceUrl: String,
    emailDiscoveryLog: [{
        url: String,
        pagesVisited: [String],
        emailsFound: [String],
        duration: Number,
        timestamp: { type: Date, default: Date.now },
        error: String
    }]
}, {
    timestamps: true
});

// Compound index to avoid duplicates within the same job or globally if desired
ScrapedLeadSchema.index({ businessName: 1, phone: 1 }, { unique: false });
ScrapedLeadSchema.index({ businessName: 1, address: 1 }, { unique: false });

// Optimize CRM, historical, and routing queries
ScrapedLeadSchema.index({ assignedTo: 1 });
ScrapedLeadSchema.index({ batchId: 1 });
ScrapedLeadSchema.index({ jobId: 1 });
ScrapedLeadSchema.index({ isImported: 1 });

// Optimize CRM status, filtering, search, and pagination
ScrapedLeadSchema.index({ status: 1 });
ScrapedLeadSchema.index({ tags: 1 });
ScrapedLeadSchema.index({ source: 1 });
ScrapedLeadSchema.index({ hasWebsite: 1 });
ScrapedLeadSchema.index({ city: 1 });
ScrapedLeadSchema.index({ category: 1 });
ScrapedLeadSchema.index({ emailDiscoveryStatus: 1 });
ScrapedLeadSchema.index({ emailSource: 1 });
// Compound indexes for workstation filtering and pagination
ScrapedLeadSchema.index({ isImported: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('ScrapedLead', ScrapedLeadSchema);

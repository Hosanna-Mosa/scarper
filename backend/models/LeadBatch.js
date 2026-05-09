const mongoose = require('mongoose');

const LeadBatchSchema = new mongoose.Schema({
    batchName: {
        type: String,
        required: true
    },
    agentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    leadCount: {
        type: Number,
        required: true
    },
    missionNames: [String], // Missions involved in this batch
    createdAt: {
        type: Date,
        default: Date.now
    },
    isCompleted: {
        type: Boolean,
        default: false
    },
    completedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('LeadBatch', LeadBatchSchema);

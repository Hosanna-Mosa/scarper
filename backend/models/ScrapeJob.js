const mongoose = require('mongoose');

const ScrapeJobSchema = new mongoose.Schema({
    jobId: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        default: 'Untitled Mission'
    },
    type: {
        type: String,
        enum: ['JustDial', 'GoogleMaps'],
        required: true
    },
    status: {
        type: String,
        enum: ['started', 'running', 'done', 'error'],
        default: 'started'
    },
    progress: {
        type: Number,
        default: 0
    },
    params: {
        type: Object
    },
    resultCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('ScrapeJob', ScrapeJobSchema);

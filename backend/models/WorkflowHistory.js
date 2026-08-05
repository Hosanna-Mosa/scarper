const mongoose = require('mongoose');

const WorkflowHistorySchema = new mongoose.Schema({
    mappingId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'WorkflowMapping',
        required: true
    },
    action: {
        type: String,
        enum: ['created', 'updated', 'synced', 'imported', 'exported', 'activated', 'deactivated', 'deleted'],
        required: true
    },
    version: {
        type: Number,
        default: 1
    },
    details: {
        type: String,
        default: ''
    },
    performedBy: {
        type: String,
        default: 'admin'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('WorkflowHistory', WorkflowHistorySchema);

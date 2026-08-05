const mongoose = require('mongoose');

const WorkflowVersionSchema = new mongoose.Schema({
    mappingId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'WorkflowMapping',
        required: true
    },
    versionNumber: {
        type: Number,
        required: true
    },
    nodesJson: {
        type: mongoose.Schema.Types.Mixed,
        default: []
    },
    changedBy: {
        type: String,
        default: 'admin'
    },
    changeSummary: {
        type: String,
        default: 'Version snapshot'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('WorkflowVersion', WorkflowVersionSchema);

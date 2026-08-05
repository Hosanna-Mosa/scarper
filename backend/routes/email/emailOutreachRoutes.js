const express = require('express');
const router = express.Router();
const emailOutreachController = require('../../controllers/email/emailOutreachController');
const { protect } = require('../../middleware/authMiddleware');

// Dashboard & KPI Stats
router.get('/stats', protect, emailOutreachController.getStats);

// Drafts Endpoints
router.get('/drafts', protect, emailOutreachController.getDrafts);
router.post('/drafts', protect, emailOutreachController.createDraft);
router.post('/drafts/bulk-action', protect, emailOutreachController.bulkAction);
router.post('/drafts/bulk-prepare', protect, emailOutreachController.bulkPrepareDrafts);
router.get('/drafts/:id', protect, emailOutreachController.getDraftById);
router.put('/drafts/:id', protect, emailOutreachController.updateDraft);
router.delete('/drafts/:id', protect, emailOutreachController.deleteDraft);

// Recipients Endpoint
router.get('/recipients', protect, emailOutreachController.getRecipients);

// History Log Endpoint
router.get('/history', protect, emailOutreachController.getHistory);

module.exports = router;

const express = require('express');
const router = express.Router();
const emailAutomationController = require('../../controllers/email/emailAutomationController');
const { protect } = require('../../middleware/authMiddleware');

// KPI Stats & Analytics
router.get('/stats', protect, emailAutomationController.getStats);
router.get('/analytics', protect, emailAutomationController.getAutomationAnalytics);

// History Logs
router.get('/history', protect, emailAutomationController.getAutomationHistory);

// Sequence Formulas CRUD
router.get('/sequences', protect, emailAutomationController.getSequences);
router.get('/sequences/:id', protect, emailAutomationController.getSequenceById);
router.post('/sequences', protect, emailAutomationController.createSequence);
router.put('/sequences/:id', protect, emailAutomationController.updateSequence);
router.delete('/sequences/:id', protect, emailAutomationController.deleteSequence);

// Sequence Actions
router.post('/sequences/:id/duplicate', protect, emailAutomationController.duplicateSequence);
router.post('/sequences/:id/toggle', protect, emailAutomationController.toggleSequenceStatus);

// Enrollment & Worker Execution
router.post('/enroll', protect, emailAutomationController.enrollLeadsInSequence);
router.post('/process-worker', protect, emailAutomationController.processAutomationWorker);

module.exports = router;

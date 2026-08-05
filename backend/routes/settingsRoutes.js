const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { protect } = require('../middleware/authMiddleware');

router.post('/test-smtp', protect, settingsController.testSmtpConnection);
router.post('/test-ai', protect, settingsController.testAiConnection);

// Multi-SMTP Pool Management Routes
router.get('/smtp-pool', protect, settingsController.getSmtpPool);
router.post('/smtp-pool', protect, settingsController.addSmtpAccount);
router.delete('/smtp-pool/:id', protect, settingsController.deleteSmtpAccount);
router.put('/smtp-pool/:id/toggle', protect, settingsController.toggleSmtpAccount);

module.exports = router;

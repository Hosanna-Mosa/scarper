const express = require('express');
const router = express.Router();
const smtpSendController = require('../../controllers/email/smtpSendController');
const { protect } = require('../../middleware/authMiddleware');

// SMTP Transporter Validation
router.post('/validate-config', protect, smtpSendController.validateSmtpConfig);

// Single Email Dispatch
router.post('/send-single', protect, smtpSendController.sendSingleDraft);

// Queue Endpoints
router.post('/queue-bulk', protect, smtpSendController.queueBulkSending);
router.get('/queue-status', protect, smtpSendController.getQueueStatus);
router.post('/queue-process', protect, smtpSendController.processQueueNext);
router.post('/queue-cancel', protect, smtpSendController.cancelQueue);

// Sent & Failed Logs
router.get('/sent', protect, smtpSendController.getSentEmails);
router.get('/failed', protect, smtpSendController.getFailedEmails);
router.post('/failed/:id/retry', protect, smtpSendController.retryFailedEmail);

// Audit Logs
router.get('/logs', protect, smtpSendController.getEmailLogs);

module.exports = router;

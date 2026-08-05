const express = require('express');
const inboxController = require('../../controllers/inbox/inboxController');
const { protect } = require('../../middleware/authMiddleware');

const router = express.Router();

router.get('/analytics', protect, inboxController.getAnalytics);
router.get('/search', protect, inboxController.searchInbox);
router.post('/sync', protect, inboxController.syncInbox);
router.post('/classify', protect, inboxController.classifyMessage);
router.post('/send', protect, inboxController.sendMessage);
router.post('/reply', protect, inboxController.replyToThread);

router.get('/', protect, inboxController.getThreads);
router.get('/:id', protect, inboxController.getThreadById);

module.exports = router;

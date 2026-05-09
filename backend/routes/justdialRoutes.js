const express = require('express');
const justdialController = require('../controllers/justdialController');
const router = express.Router();

const { protect, admin } = require('../middleware/authMiddleware');

router.post('/scrape', protect, admin, justdialController.startScrape);
router.get('/status/:jobId', protect, admin, justdialController.getStatus);
router.get('/results/:jobId', protect, admin, justdialController.getResults);
router.get('/export/:jobId', protect, admin, justdialController.exportResults);

module.exports = router;

const express = require('express');
const justdialController = require('../../controllers/scraper/justdialController');
const { protect, admin } = require('../../middleware/authMiddleware');

const router = express.Router();

router.post('/scrape', protect, justdialController.startScrape);
router.get('/status/:jobId', protect, justdialController.getStatus);
router.get('/results/:jobId', protect, justdialController.getResults);
router.get('/export/:jobId', protect, justdialController.exportResults);

module.exports = router;

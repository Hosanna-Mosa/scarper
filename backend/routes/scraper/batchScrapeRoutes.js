const express = require('express');
const router = express.Router();
const batchScrapeController = require('../../controllers/scraper/batchScrapeController');

router.post('/batch', batchScrapeController.handleBatchStream);

module.exports = router;

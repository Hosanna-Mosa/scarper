const express = require('express');
const googlemapsController = require('../../controllers/scraper/googlemapsController');
const { protect, admin } = require('../../middleware/authMiddleware');

const router = express.Router();

router.post('/probe', protect, googlemapsController.probe);
router.post('/scrape', protect, googlemapsController.startScrape);
router.post('/webhook', googlemapsController.handleWebhook);
router.get('/status/:jobId', protect, googlemapsController.getStatus);
router.get('/results/:jobId', protect, googlemapsController.getResults);
router.get('/export/:jobId', protect, googlemapsController.exportResults);

module.exports = router;

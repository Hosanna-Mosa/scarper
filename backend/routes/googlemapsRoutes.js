const express = require('express');
const googlemapsController = require('../controllers/googlemapsController');
const router = express.Router();

const { protect, admin } = require('../middleware/authMiddleware');

router.post('/probe', protect, admin, googlemapsController.probe);
router.post('/scrape', protect, admin, googlemapsController.startScrape);
router.get('/status/:jobId', protect, admin, googlemapsController.getStatus);
router.get('/results/:jobId', protect, admin, googlemapsController.getResults);
router.get('/export/:jobId', protect, admin, googlemapsController.exportResults);

module.exports = router;

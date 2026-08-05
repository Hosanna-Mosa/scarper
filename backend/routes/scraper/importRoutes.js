const express = require('express');
const importController = require('../../controllers/scraper/importController');
const { protect, admin } = require('../../middleware/authMiddleware');

const router = express.Router();

router.post('/import', protect, importController.importLeads);

module.exports = router;

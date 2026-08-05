const express = require('express');
const leadController = require('../../controllers/lead/leadController');
const { protect } = require('../../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, leadController.getDashboardStats);

module.exports = router;

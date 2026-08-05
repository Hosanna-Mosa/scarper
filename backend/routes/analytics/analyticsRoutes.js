const express = require('express');
const analyticsController = require('../../controllers/analytics/analyticsController');
const { protect } = require('../../middleware/authMiddleware');

const router = express.Router();

router.get('/dashboard', protect, analyticsController.getDashboard);
router.get('/leads', protect, analyticsController.getLeadAnalytics);
router.get('/revenue', protect, analyticsController.getRevenueAnalytics);
router.get('/reports', protect, analyticsController.exportReport);

module.exports = router;

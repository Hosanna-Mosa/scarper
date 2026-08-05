const express = require('express');
const dealController = require('../../controllers/deal/dealController');
const { protect } = require('../../middleware/authMiddleware');

const router = express.Router();

router.get('/analytics', protect, dealController.getAnalytics);
router.get('/pipelines', protect, dealController.getPipelines);

router.get('/tasks', protect, dealController.getTasks);
router.post('/tasks', protect, dealController.createTask);

router.get('/meetings', protect, dealController.getMeetings);
router.post('/meetings', protect, dealController.createMeeting);

router.get('/', protect, dealController.getDeals);
router.post('/', protect, dealController.createDeal);
router.get('/:id', protect, dealController.getDealById);
router.put('/:id', protect, dealController.updateDeal);
router.put('/:id/stage', protect, dealController.updateDealStage);
router.delete('/:id', protect, dealController.deleteDeal);

module.exports = router;

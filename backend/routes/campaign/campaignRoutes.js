const express = require('express');
const campaignController = require('../../controllers/campaign/campaignController');
const { protect } = require('../../middleware/authMiddleware');

const router = express.Router();

router.get('/analytics', protect, campaignController.getAnalytics);
router.get('/queue', protect, campaignController.getQueue);

router.get('/', protect, campaignController.getCampaigns);
router.post('/', protect, campaignController.createCampaign);

router.get('/:id', protect, campaignController.getCampaignById);
router.put('/:id', protect, campaignController.updateCampaign);
router.delete('/:id', protect, campaignController.deleteCampaign);

router.post('/:id/enroll', protect, campaignController.enrollLeads);
router.post('/:id/pause', protect, campaignController.pauseCampaign);
router.post('/:id/resume', protect, campaignController.resumeCampaign);
router.post('/:id/cancel', protect, campaignController.cancelCampaign);

router.get('/:id/timeline', protect, campaignController.getTimeline);
router.get('/:id/logs', protect, campaignController.getLogs);

module.exports = router;

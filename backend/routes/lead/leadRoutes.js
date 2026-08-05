const express = require('express');
const leadController = require('../../controllers/lead/leadController');
const { protect, admin } = require('../../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, leadController.getLeads);
router.get('/module-breakdown-leads', protect, leadController.getModuleBreakdownLeads);
router.get('/segmentation-stats', protect, leadController.getSegmentationStats);
router.get('/:id', protect, leadController.getLeadById);
router.put('/:id', protect, leadController.updateLead);
router.patch('/:id/status', protect, leadController.updateLeadStatus);
router.patch('/:id/tags', protect, leadController.updateLeadTags);
router.post('/:id/notes', protect, leadController.addLeadNote);
router.delete('/:id', protect, admin, leadController.deleteLead);

module.exports = router;

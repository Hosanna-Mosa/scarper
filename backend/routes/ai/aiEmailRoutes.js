const express = require('express');
const router = express.Router();
const aiEmailController = require('../../controllers/ai/aiEmailController');
const { protect } = require('../../middleware/authMiddleware');

// Dashboard & Generation Stats
router.get('/stats', protect, aiEmailController.getStats);

// Generation Endpoint
router.post('/generate', protect, aiEmailController.generateEmail);

// Drafts Endpoints
router.get('/drafts', protect, aiEmailController.getDrafts);
router.post('/drafts', protect, aiEmailController.saveDraft);
router.get('/drafts/:id', protect, aiEmailController.getDraftById);
router.put('/drafts/:id', protect, aiEmailController.updateDraft);
router.delete('/drafts/:id', protect, aiEmailController.deleteDraft);

// Templates Endpoints
router.get('/templates', protect, aiEmailController.getTemplates);
router.post('/templates', protect, aiEmailController.createTemplate);
router.put('/templates/:id', protect, aiEmailController.updateTemplate);
router.delete('/templates/:id', protect, aiEmailController.deleteTemplate);

// Template AI Refinement
router.post('/refine-template', protect, aiEmailController.refineTemplate);

module.exports = router;

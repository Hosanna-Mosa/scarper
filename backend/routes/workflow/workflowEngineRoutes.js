const express = require('express');
const workflowEngineController = require('../../controllers/workflow/workflowEngineController');
const { protect } = require('../../middleware/authMiddleware');

const router = express.Router();

router.get('/definitions', protect, workflowEngineController.getDefinitions);
router.post('/definitions', protect, workflowEngineController.createDefinition);
router.delete('/definitions/:id', protect, workflowEngineController.deleteDefinition);
router.get('/executions', protect, workflowEngineController.getExecutions);
router.get('/analytics', protect, workflowEngineController.getAnalytics);
router.post('/recover/:executionId', protect, workflowEngineController.recoverExecution);
router.post('/run/:definitionId', protect, workflowEngineController.runWorkflowManually);
router.post('/autonomous-prospecting', protect, workflowEngineController.startAutonomousProspecting);
router.get('/autonomous-prospecting/status', protect, workflowEngineController.getAutonomousStatus);

module.exports = router;

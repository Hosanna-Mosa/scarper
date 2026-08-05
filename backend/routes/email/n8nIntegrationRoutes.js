const express = require('express');
const router = express.Router();
const n8nIntegrationController = require('../../controllers/email/n8nIntegrationController');
const { protect } = require('../../middleware/authMiddleware');

// Connection & Configuration Settings
router.get('/config', protect, n8nIntegrationController.getConfig);
router.put('/config', protect, n8nIntegrationController.updateConfig);
router.post('/test-connection', protect, n8nIntegrationController.testConnection);

// KPI Stats
router.get('/stats', protect, n8nIntegrationController.getStats);

// Synced Workflows Management
router.get('/synced-workflows', protect, n8nIntegrationController.getSyncedWorkflows);
router.post('/sync/:sequenceId', protect, n8nIntegrationController.syncWorkflow);
router.post('/force-sync-all', protect, n8nIntegrationController.forceSyncAllWorkflows);

// Ingress Webhook Callback (Public for n8n engine callbacks)
router.post('/webhook/:syncId', n8nIntegrationController.handleWebhookTrigger);

// Execution Logs & Retries
router.get('/logs', protect, n8nIntegrationController.getExecutionLogs);
router.post('/logs/:id/retry', protect, n8nIntegrationController.retryFailedExecution);

// Sprint 21 Runtime Monitoring API Endpoints
router.get('/runtime', protect, n8nIntegrationController.getRuntimeMetrics);
router.get('/executions', protect, n8nIntegrationController.getExecutions);
router.get('/executions/:id', protect, n8nIntegrationController.getExecutionDetails);
router.post('/executions/:id/retry', protect, n8nIntegrationController.retryFailedExecution);
router.post('/executions/retry-all', protect, n8nIntegrationController.retryAllFailed);
router.post('/executions/:id/cancel', protect, n8nIntegrationController.cancelExecution);
router.delete('/executions/:id', protect, n8nIntegrationController.deleteExecution);

module.exports = router;

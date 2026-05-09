const express = require('express');
const historyController = require('../controllers/historyController');
const googlemapsController = require('../controllers/googlemapsController');
const justdialController = require('../controllers/justdialController');
const leadAssignmentController = require('../controllers/leadAssignmentController');
const { protect, admin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/history/jobs', protect, admin, historyController.getJobs);
router.delete('/history/jobs/:id', protect, admin, historyController.deleteJob);
router.get('/history/leads', protect, historyController.getLeads);
router.get('/history/leads/export', protect, admin, historyController.exportLeads);
router.get('/history/leads/:id', protect, historyController.getLeadById);

// Assignment & CRM Routes
router.get('/agents', protect, admin, leadAssignmentController.getAgents);
router.post('/assign', protect, admin, leadAssignmentController.assignLeads);
router.put('/leads/:id/work', protect, leadAssignmentController.updateLeadWork);
router.get('/my-reminders', protect, leadAssignmentController.getMyReminders);
router.post('/mark-reminders-seen', protect, leadAssignmentController.markRemindersSeen);
router.get('/lead-stats', protect, admin, leadAssignmentController.getLeadStats);
router.get('/agent-batches/:agentId', protect, leadAssignmentController.getAgentBatches);

router.post('/webhook/googlemaps', googlemapsController.handleWebhook);
router.post('/webhook/justdial', justdialController.handleWebhook);

module.exports = router;

const express = require('express');
const historyController = require('../../controllers/scraper/historyController');
const googlemapsController = require('../../controllers/scraper/googlemapsController');
const justdialController = require('../../controllers/scraper/justdialController');
const leadAssignmentController = require('../../controllers/lead/leadAssignmentController');
const auditController = require('../../controllers/websiteAudit/auditController');
const aiController = require('../../controllers/ai/aiController');
const campaignController = require('../../controllers/campaign/campaignController');
const timelineController = require('../../controllers/lead/timelineController');
const { protect, admin } = require('../../middleware/authMiddleware');

const router = express.Router();

// Scraper Mission & Results History routes
router.get('/history/jobs', protect, historyController.getJobs);
router.delete('/history/jobs/:id', protect, admin, historyController.deleteJob);
router.get('/history/leads', protect, historyController.getLeads);
router.get('/history/leads/export', protect, admin, historyController.exportLeads);
router.get('/history/leads/:id', protect, historyController.getLeadById);

// Website Audit Routes
router.post('/leads/:id/audit', protect, auditController.triggerAudit);
router.get('/leads/:id/audit', protect, auditController.getAudit);

// AI Scoring & Personalization Routes
router.post('/leads/:id/score', protect, aiController.scoreLead);
router.post('/leads/:id/ai-draft', protect, aiController.generateDraft);

// Campaign Routes
router.post('/campaigns', protect, campaignController.createCampaign);
router.get('/campaigns', protect, campaignController.getCampaigns);
router.post('/campaigns/add-leads', protect, campaignController.addLeadsToCampaign);

// Timeline & Notification Routes
router.get('/leads/:id/timeline', protect, timelineController.getTimeline);
router.get('/notifications', protect, timelineController.getNotifications);
router.post('/notifications/read', protect, timelineController.markNotificationsRead);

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
router.post('/webhook/progress-sequence', campaignController.progressSequence);
router.post('/webhook/reply-detect', campaignController.handleReplyDetectWebhook);

module.exports = router;

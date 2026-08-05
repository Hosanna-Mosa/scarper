const EmailCampaign = require('../../models/EmailCampaign');
const CampaignQueue = require('../../models/CampaignQueue');
const CampaignTimeline = require('../../models/CampaignTimeline');
const CampaignExecutionLog = require('../../models/CampaignExecutionLog');
const campaignService = require('../../services/campaign/campaignService');

const campaignController = {
    // GET /api/campaigns/analytics
    getAnalytics: async (req, res) => {
        try {
            const analytics = await campaignService.getAnalytics();
            res.json({ success: true, data: analytics });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/campaigns
    getCampaigns: async (req, res) => {
        try {
            const { search, status } = req.query;
            const query = {};

            if (status && status !== 'ALL') query.status = status;
            if (search) {
                query.$or = [
                    { name: { $regex: search, $options: 'i' } },
                    { description: { $regex: search, $options: 'i' } }
                ];
            }

            const campaigns = await EmailCampaign.find(query).sort({ updatedAt: -1 }).lean();
            res.json({ success: true, data: campaigns });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/campaigns/:id
    getCampaignById: async (req, res) => {
        try {
            const campaign = await EmailCampaign.findById(req.params.id).lean();
            if (!campaign) return res.status(404).json({ success: false, message: 'Campaign not found' });
            res.json({ success: true, data: campaign });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/campaigns
    createCampaign: async (req, res) => {
        try {
            const campaign = await campaignService.createCampaign(req.body);
            res.status(201).json({ success: true, data: campaign });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // PUT /api/campaigns/:id
    updateCampaign: async (req, res) => {
        try {
            const campaign = await EmailCampaign.findByIdAndUpdate(req.params.id, req.body, { new: true });
            if (!campaign) return res.status(404).json({ success: false, message: 'Campaign not found' });
            res.json({ success: true, data: campaign });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // DELETE /api/campaigns/:id
    deleteCampaign: async (req, res) => {
        try {
            const { id } = req.params;
            await EmailCampaign.findByIdAndDelete(id);
            await CampaignQueue.deleteMany({ campaignId: id });
            await CampaignTimeline.deleteMany({ campaignId: id });
            await CampaignExecutionLog.deleteMany({ campaignId: id });
            res.json({ success: true, message: 'Campaign deleted successfully' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/campaigns/:id/enroll
    enrollLeads: async (req, res) => {
        try {
            const { leadIds = [] } = req.body;
            const result = await campaignService.enrollLeads(req.params.id, leadIds);
            res.json({ success: true, message: `Enrolled ${result.enrolled} leads`, data: result });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/campaigns/:id/pause
    pauseCampaign: async (req, res) => {
        try {
            const campaign = await campaignService.pauseCampaign(req.params.id);
            res.json({ success: true, message: 'Campaign paused', data: campaign });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/campaigns/:id/resume
    resumeCampaign: async (req, res) => {
        try {
            const campaign = await campaignService.resumeCampaign(req.params.id);
            res.json({ success: true, message: 'Campaign resumed', data: campaign });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/campaigns/:id/cancel
    cancelCampaign: async (req, res) => {
        try {
            const campaign = await campaignService.cancelCampaign(req.params.id);
            res.json({ success: true, message: 'Campaign cancelled', data: campaign });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/campaigns/:id/timeline
    getTimeline: async (req, res) => {
        try {
            const timeline = await CampaignTimeline.find({ campaignId: req.params.id }).sort({ timestamp: -1 }).lean();
            res.json({ success: true, data: timeline });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/campaigns/:id/logs
    getLogs: async (req, res) => {
        try {
            const logs = await CampaignExecutionLog.find({ campaignId: req.params.id })
                .populate('leadId', 'businessName website email city')
                .sort({ timestamp: -1 })
                .limit(100)
                .lean();
            res.json({ success: true, data: logs });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/campaigns/queue
    getQueue: async (req, res) => {
        try {
            const { status, limit = 50 } = req.query;
            const query = {};
            if (status && status !== 'ALL') query.status = status;

            const queue = await CampaignQueue.find(query)
                .populate('campaignId', 'name status')
                .populate('leadId', 'businessName city website')
                .sort({ scheduledFor: 1 })
                .limit(Number(limit))
                .lean();

            res.json({ success: true, data: queue });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // Legacy Backwards-Compatibility Aliases
    addLeadsToCampaign: async (req, res) => {
        try {
            const { campaignId, leadIds = [] } = req.body;
            const targetId = campaignId || req.params.id;
            const result = await campaignService.enrollLeads(targetId, leadIds);
            res.json({ success: true, message: `Enrolled ${result.enrolled} leads`, data: result });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    progressSequence: async (req, res) => {
        try {
            res.json({ success: true, message: 'Sequence progression handled by background queue worker.' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    handleReplyDetectWebhook: async (req, res) => {
        try {
            const { leadId } = req.body;
            if (leadId) {
                const ScrapedLead = require('../../models/ScrapedLead');
                await ScrapedLead.updateOne({ _id: leadId }, { $set: { status: 'INTERESTED', replied: true } });
            }
            res.json({ success: true, message: 'Reply webhook processed' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
};

module.exports = campaignController;

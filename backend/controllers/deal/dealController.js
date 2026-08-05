const Pipeline = require('../../models/Pipeline');
const Deal = require('../../models/Deal');
const Task = require('../../models/Task');
const Meeting = require('../../models/Meeting');
const DealActivity = require('../../models/DealActivity');
const dealService = require('../../services/deal/dealService');

const dealController = {
    // GET /api/deals/analytics
    getAnalytics: async (req, res) => {
        try {
            const analytics = await dealService.getAnalytics();
            res.json({ success: true, data: analytics });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/pipelines
    getPipelines: async (req, res) => {
        try {
            const pipeline = await dealService.ensureDefaultPipeline();
            const pipelines = await Pipeline.find().lean();
            res.json({ success: true, data: pipelines });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/deals
    getDeals: async (req, res) => {
        try {
            const { search, stage, status, score } = req.query;
            const query = {};

            if (stage && stage !== 'ALL') query.stageName = stage;
            if (status && status !== 'ALL') query.status = status;
            if (score && score !== 'ALL') query.aiOpportunityScore = score;

            if (search) {
                query.$or = [
                    { dealName: { $regex: search, $options: 'i' } },
                    { company: { $regex: search, $options: 'i' } },
                    { contactName: { $regex: search, $options: 'i' } }
                ];
            }

            const deals = await Deal.find(query).sort({ updatedAt: -1 }).lean();
            res.json({ success: true, data: deals });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/deals/:id
    getDealById: async (req, res) => {
        try {
            const deal = await Deal.findById(req.params.id)
                .populate('leadId', 'businessName email phone city website')
                .lean();

            if (!deal) return res.status(404).json({ success: false, message: 'Deal not found' });

            const activities = await DealActivity.find({ dealId: deal._id }).sort({ timestamp: -1 }).lean();
            const tasks = await Task.find({ dealId: deal._id }).lean();
            const meetings = await Meeting.find({ dealId: deal._id }).lean();

            res.json({ success: true, data: { deal, activities, tasks, meetings } });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/deals
    createDeal: async (req, res) => {
        try {
            const deal = await dealService.createDeal(req.body);
            res.status(201).json({ success: true, data: deal });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // PUT /api/deals/:id
    updateDeal: async (req, res) => {
        try {
            const deal = await Deal.findByIdAndUpdate(req.params.id, req.body, { new: true });
            if (!deal) return res.status(404).json({ success: false, message: 'Deal not found' });
            res.json({ success: true, data: deal });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // PUT /api/deals/:id/stage
    updateDealStage: async (req, res) => {
        try {
            const { stageName } = req.body;
            const deal = await dealService.updateDealStage(req.params.id, stageName);
            res.json({ success: true, data: deal });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // DELETE /api/deals/:id
    deleteDeal: async (req, res) => {
        try {
            await Deal.findByIdAndDelete(req.params.id);
            await DealActivity.deleteMany({ dealId: req.params.id });
            res.json({ success: true, message: 'Deal deleted successfully' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/tasks
    getTasks: async (req, res) => {
        try {
            const tasks = await Task.find().populate('dealId', 'dealName company').sort({ dueDate: 1 }).lean();
            res.json({ success: true, data: tasks });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/tasks
    createTask: async (req, res) => {
        try {
            const task = await Task.create(req.body);
            res.status(201).json({ success: true, data: task });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/meetings
    getMeetings: async (req, res) => {
        try {
            const meetings = await Meeting.find().populate('dealId', 'dealName company').sort({ date: 1 }).lean();
            res.json({ success: true, data: meetings });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/meetings
    createMeeting: async (req, res) => {
        try {
            const meeting = await Meeting.create(req.body);
            res.status(201).json({ success: true, data: meeting });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
};

module.exports = dealController;

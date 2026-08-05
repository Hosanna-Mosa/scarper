const ScrapeJob = require('../../models/ScrapeJob');
const ScrapedLead = require('../../models/ScrapedLead');

const historyController = {
    getJobs: async (req, res) => {
        try {
            const jobs = await ScrapeJob.find().sort({ createdAt: -1 });
            res.json({ success: true, data: jobs });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    getLeads: async (req, res) => {
        try {
            const { jobId, source, search, assigned, agentId, batchId } = req.query;
            const query = {};
            
            // SECURITY: If agent, force filter by assignedTo and ignore other agentId filters
            if (req.user.role === 'agent') {
                query.assignedTo = req.user._id;
            } else {
                // Admin can filter by anything
                if (assigned === 'true') query.assignedTo = { $ne: null };
                if (assigned === 'false') query.assignedTo = null;
                if (agentId) query.assignedTo = agentId;
            }

            if (jobId) query.jobId = jobId;
            if (source) query.source = source;
            if (batchId) query.batchId = batchId;
            
            if (req.query.hasWebsite === 'true') query.hasWebsite = true;
            if (req.query.hasWebsite === 'false') query.hasWebsite = false;
            
            if (search) {
                const matchingJobs = await ScrapeJob.find({ 
                    $or: [
                        { name: { $regex: search, $options: 'i' } },
                        { jobId: search }
                    ]
                }).select('jobId');
                const matchingJobIds = matchingJobs.map(j => j.jobId);

                query.$or = [
                    { businessName: { $regex: search, $options: 'i' } },
                    { city: { $regex: search, $options: 'i' } },
                    { category: { $regex: search, $options: 'i' } },
                    { address: { $regex: search, $options: 'i' } },
                    { jobId: { $in: matchingJobIds } }
                ];
            }

            const leads = await ScrapedLead.find(query).sort({ createdAt: -1 }).lean();
            
            // Get unique jobIds
            const jobIds = [...new Set(leads.map(l => l.jobId).filter(Boolean))];
            const jobs = await ScrapeJob.find({ jobId: { $in: jobIds } }).lean();
            const jobMap = jobs.reduce((acc, job) => {
                acc[job.jobId] = job.name;
                return acc;
            }, {});

            const leadsWithJobNames = leads.map(l => ({
                ...l,
                missionName: jobMap[l.jobId] || 'Untitled Mission'
            }));
                
            res.json({ 
                success: true, 
                data: leadsWithJobNames, 
                count: leadsWithJobNames.length
            });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    exportLeads: async (req, res) => {
        try {
            // SECURITY: Export is admin-only (already protected in routes), 
            // but we add a safety check here too.
            if (req.user.role !== 'admin') {
                return res.status(403).json({ success: false, message: 'Only admins can export data' });
            }

            const { jobId, source, search } = req.query;
            const query = {};
            
            if (jobId) query.jobId = jobId;
            if (source) query.source = source;
            if (req.query.hasWebsite === 'true') query.hasWebsite = true;
            if (req.query.hasWebsite === 'false') query.hasWebsite = false;
            
            if (search) {
                query.$or = [
                    { businessName: { $regex: search, $options: 'i' } },
                    { city: { $regex: search, $options: 'i' } },
                    { category: { $regex: search, $options: 'i' } },
                    { address: { $regex: search, $options: 'i' } }
                ];
            }

            const leads = await ScrapedLead.find(query).sort({ createdAt: -1 });
            
            const fields = [
                'businessName', 'phone', 'website', 'address', 'city', 
                'category', 'rating', 'reviewsCount', 'sourceUrl', 'createdAt'
            ];
            
            let csv = fields.join(',') + '\n';
            
            leads.forEach(lead => {
                const row = fields.map(field => {
                    let val = lead[field] || '';
                    val = val.toString().replace(/"/g, '""');
                    if (val.includes(',') || val.includes('\n')) val = `"${val}"`;
                    return val;
                });
                csv += row.join(',') + '\n';
            });

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=scraped_leads.csv');
            res.status(200).send(csv);
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    getLeadById: async (req, res) => {
        try {
            const lead = await ScrapedLead.findById(req.params.id);
            if (!lead) return res.status(404).json({ success: false, message: 'Lead not found' });
            
            // SECURITY: If agent, check if assigned
            if (req.user.role === 'agent' && lead.assignedTo?.toString() !== req.user._id.toString()) {
                return res.status(403).json({ success: false, message: 'Access denied to this lead profile' });
            }

            res.json({ success: true, data: lead });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    deleteJob: async (req, res) => {
        try {
            const { id } = req.params;
            const job = await ScrapeJob.findById(id);
            if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

            // Delete associated leads
            await ScrapedLead.deleteMany({ jobId: job.jobId });
            
            // Delete the job itself
            await ScrapeJob.findByIdAndDelete(id);

            res.json({ success: true, message: 'Job and associated leads deleted successfully' });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    }
};

module.exports = historyController;

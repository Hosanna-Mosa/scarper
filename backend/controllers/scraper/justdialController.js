const justdialService = require('../../services/scraper/justdialService');
const ScrapeJob = require('../../models/ScrapeJob');
const ScrapedLead = require('../../models/ScrapedLead');
const apiKeyController = require('./apiKeyController');

const justdialController = {
    startScrape: async (req, res, next) => {
        try {
            const { name } = req.body;
            const result = await justdialService.startScrape(req.body);
            
            // Create job in DB
            await ScrapeJob.create({
                jobId: result.job_id,
                name: name || `JustDial Scrape ${new Date().toLocaleDateString()}`,
                type: 'JustDial',
                status: 'started',
                params: req.body
            });

            res.json({ success: true, data: result });
        } catch (error) {
            const statusCode = error.response ? error.response.status : 500;
            const message = error.response ? error.response.data.error || error.message : error.message;

            const lowerMsg = (message || '').toLowerCase();
            if (lowerMsg.includes('limit') || lowerMsg.includes('exceeded') || lowerMsg.includes('quota') || lowerMsg.includes('key') || statusCode === 429 || statusCode === 401) {
                apiKeyController.setApiError('JustDial', 'JustDial Scraper API key limit is exceeded.');
            }

            res.status(statusCode).json({ success: false, error: message });
        }
    },
    getStatus: async (req, res, next) => {
        try {
            const result = await justdialService.getStatus(req.params.jobId);
            
            // Update status in DB
            await ScrapeJob.findOneAndUpdate(
                { jobId: req.params.jobId },
                { status: result.status, progress: result.progress }
            );

            if (result.status === 'error' || (result.error && (result.error.toLowerCase().includes('limit') || result.error.toLowerCase().includes('exceeded')))) {
                apiKeyController.setApiError('JustDial', result.error || 'JustDial Scraper API key limit is exceeded.');
            }

            res.json({ success: true, data: result });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    getResults: async (req, res, next) => {
        try {
            let result = { data: [], count: 0 };
            try {
                result = await justdialService.getResults(req.params.jobId);
            } catch (err) {
                console.warn(`[getResults] Scraper job not found on python scraper server: ${err.message}. Relying on local database cached leads.`);
            }
            
            // If job is done, sync leads to DB
            if (result.data && result.data.length > 0) {
                const leadsToSave = result.data.map(lead => ({
                    source: 'JustDial',
                    jobId: req.params.jobId,
                    businessName: lead['Salon Name'],
                    phone: lead['Phone'],
                    email: lead['Email'],
                    website: lead['Website'],
                    address: lead['Address'],
                    rating: lead['Rating'],
                    category: lead['Category'],
                    sourceQuery: lead['Source Query'],
                    sourceUrl: lead['Source URL']
                }));

                // Bulk upsert would be better, but for now simple insertMany (ignoring duplicates in this simplified logic)
                // In production, you'd use bulkWrite with filter on businessName + phone
                await ScrapedLead.insertMany(leadsToSave, { ordered: false }).catch(() => {});
                
                await ScrapeJob.findOneAndUpdate(
                    { jobId: req.params.jobId },
                    { resultCount: result.count }
                );
            }

            res.json({ success: true, data: result });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    exportResults: async (req, res, next) => {
        try {
            const response = await justdialService.exportResults(req.params.jobId);
            res.setHeader('Content-Disposition', `attachment; filename=justdial_results_${req.params.jobId}.csv`);
            res.setHeader('Content-Type', 'text/csv');
            response.data.pipe(res);
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    handleWebhook: async (req, res) => {
        try {
            const { jobId, data } = req.body;
            console.log(`[Webhook] Syncing ${data.length} JustDial leads for job ${jobId}`);

            if (data && data.length > 0) {
                const leadsToSave = data.map(lead => ({
                    source: 'JustDial',
                    jobId: jobId,
                    businessName: lead['Salon Name'],
                    phone: lead['Phone'],
                    email: lead['Email'],
                    website: lead['Website'],
                    address: lead['Address'],
                    rating: lead['Rating'],
                    category: lead['Category'],
                    sourceQuery: lead['Source Query'],
                    sourceUrl: lead['Source URL'],
                    isImported: true
                }));

                // Optimized Batch Duplicate Check (1 DB roundtrip)
                const duplicateConditions = leadsToSave.map(lead => {
                    const conditions = [];
                    if (lead.phone) conditions.push({ phone: lead.phone });
                    if (lead.address) conditions.push({ address: lead.address });
                    if (conditions.length === 0) return null;
                    return {
                        businessName: lead.businessName,
                        $or: conditions
                    };
                }).filter(Boolean);

                const existingDuplicates = duplicateConditions.length > 0
                    ? await ScrapedLead.find({ $or: duplicateConditions }).select('businessName phone address').lean()
                    : [];

                const duplicateMap = new Set();
                existingDuplicates.forEach(d => {
                    if (d.businessName) {
                        const nameKey = d.businessName.trim().toLowerCase();
                        if (d.phone) duplicateMap.add(`${nameKey}_p_${d.phone.trim()}`);
                        if (d.address) duplicateMap.add(`${nameKey}_a_${d.address.trim()}`);
                    }
                });

                const filteredLeads = leadsToSave.filter(lead => {
                    if (!lead.businessName) return true;
                    const nameKey = lead.businessName.trim().toLowerCase();
                    const phoneKey = lead.phone ? `${nameKey}_p_${lead.phone.trim()}` : null;
                    const addressKey = lead.address ? `${nameKey}_a_${lead.address.trim()}` : null;
                    return !( (phoneKey && duplicateMap.has(phoneKey)) || (addressKey && duplicateMap.has(addressKey)) );
                });

                if (filteredLeads.length > 0) {
                    console.log(`[JustDial] Saving ${filteredLeads.length} new leads (Skipped ${leadsToSave.length - filteredLeads.length} duplicates)`);
                    const createdLeads = await ScrapedLead.insertMany(filteredLeads, { ordered: false }).catch(() => []);
                    
                    try {
                        const n8nEventPublisher = require('../../services/n8n/n8nEventPublisher');
                        if (Array.isArray(createdLeads)) {
                            createdLeads.forEach(l => n8nEventPublisher.publish('lead.created', l));
                        }
                    } catch (e) {}
                }

                await ScrapeJob.findOneAndUpdate(
                    { jobId: jobId },
                    { status: 'done', resultCount: data.length }
                );
            }

            res.json({ success: true });
        } catch (error) {
            console.error('[JustDial Webhook Error]', error.message);
            res.status(500).json({ success: false, error: error.message });
        }
    }
};

module.exports = justdialController;

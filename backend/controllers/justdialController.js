const justdialService = require('../services/justdialService');
const ScrapeJob = require('../models/ScrapeJob');
const ScrapedLead = require('../models/ScrapedLead');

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

            res.json({ success: true, data: result });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    getResults: async (req, res, next) => {
        try {
            const result = await justdialService.getResults(req.params.jobId);
            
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
                    sourceUrl: lead['Source URL']
                }));

                // Duplicate Check
                const filteredLeads = [];
                for (const lead of leadsToSave) {
                    const duplicate = await ScrapedLead.findOne({
                        businessName: lead.businessName,
                        $or: [{ phone: lead.phone }, { address: lead.address }]
                    });
                    if (!duplicate) filteredLeads.push(lead);
                }

                if (filteredLeads.length > 0) {
                    console.log(`[JustDial] Saving ${filteredLeads.length} new leads (Skipped ${leadsToSave.length - filteredLeads.length} duplicates)`);
                    await ScrapedLead.insertMany(filteredLeads, { ordered: false }).catch(() => {});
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

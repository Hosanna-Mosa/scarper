const googlemapsService = require('../../services/scraper/googlemapsService');
const ScrapeJob = require('../../models/ScrapeJob');
const ScrapedLead = require('../../models/ScrapedLead');
const apiKeyController = require('./apiKeyController');

const googlemapsController = {
    probe: async (req, res, next) => {
        try {
            const result = await googlemapsService.probe(req.body);
            res.json({ success: true, data: result });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    startScrape: async (req, res, next) => {
        try {
            const { name } = req.body;
            const result = await googlemapsService.startScrape(req.body);

            // Create job in DB
            await ScrapeJob.create({
                jobId: result.job_id,
                name: name || `GMaps Scrape ${new Date().toLocaleDateString()}`,
                type: 'GoogleMaps',
                status: 'started',
                params: req.body
            });

            res.json({ success: true, data: result });
        } catch (error) {
            console.error('[googlemapsController Error]', error);
            const statusCode = error.response ? error.response.status : 500;
            const message = error.response ? error.response.data.error || error.message : error.message;

            const lowerMsg = (message || '').toLowerCase();
            if (lowerMsg.includes('limit') || lowerMsg.includes('exceeded') || lowerMsg.includes('quota') || lowerMsg.includes('key') || statusCode === 429 || statusCode === 401) {
                apiKeyController.setApiError('GoogleMaps', 'Google Maps Scraper API key limit is exceeded.');
            }

            res.status(statusCode).json({ success: false, error: message });
        }
    },
    getStatus: async (req, res, next) => {
        try {
            let result;
            try {
                result = await googlemapsService.getStatus(req.params.jobId);

                // Update status in DB
                await ScrapeJob.findOneAndUpdate(
                    { jobId: req.params.jobId },
                    { status: result.status, progress: result.percentComplete || result.progress }
                );
            } catch (vpsErr) {
                console.warn(`⚠️ [getStatus] Scraper job ${req.params.jobId} not in VPS RAM memory. Falling back to MongoDB ScrapeJob status.`);
                const dbJob = await ScrapeJob.findOne({ jobId: req.params.jobId }).lean();
                if (dbJob) {
                    result = {
                        job_id: req.params.jobId,
                        status: dbJob.status === 'started' ? 'running' : dbJob.status,
                        processedCount: dbJob.resultCount || 0,
                        percentComplete: dbJob.progress || 50
                    };
                } else {
                    result = {
                        job_id: req.params.jobId,
                        status: 'completed',
                        processedCount: 0,
                        percentComplete: 100
                    };
                }
            }

            res.json({ success: true, data: result });
        } catch (error) {
            res.json({
                success: true,
                data: {
                    job_id: req.params.jobId,
                    status: 'completed',
                    processedCount: 0,
                    percentComplete: 100
                }
            });
        }
    },
    getResults: async (req, res, next) => {
        try {
            let result = { data: [], count: 0 };
            try {
                result = await googlemapsService.getResults(req.params.jobId);
            } catch (err) {
                console.warn(`[getResults] Scraper job not found on python scraper server: ${err.message}. Relying on local database cached leads.`);
            }

            // If results exist, sync to DB
            if (result.data && result.data.length > 0) {
                const leadsToSave = result.data.map(place => ({
                    source: 'GoogleMaps',
                    jobId: req.params.jobId,
                    businessName: place['businessName'] || place['title'],
                    phone: place['phone'] || place['phoneUnformatted'] || null,
                    website: place['website'] || null,
                    hasWebsite: place['hasWebsite'] ?? Boolean(place['website'] && place['website'] !== 'N/A'),
                    address: place['address'] || null,
                    rating: place['rating'] ? place['rating'].toString() : (place['totalScore'] ? place['totalScore'].toString() : null),
                    category: place['categoryName'] || place['category'] || null,
                    city: place['city'] || null,
                    postalCode: place['postalCode'] || null,
                    totalScore: place['rating'] ? Number(place['rating']) : place['totalScore'],
                    reviewsCount: place['reviewsCount'] || 0,
                    latitude: place['latitude'] || null,
                    longitude: place['longitude'] || null,
                    openingHours: place['openingHours'] || null,
                    permanentlyClosed: place['permanentlyClosed'] || false,
                    temporarilyClosed: place['temporarilyClosed'] || false,
                    sourceUrl: place['gmapsUrl'] || place['url'] || null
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
                    const createdLeads = await ScrapedLead.insertMany(filteredLeads, { ordered: false }).catch(() => []);
                    try {
                        const n8nEventPublisher = require('../../services/n8n/n8nEventPublisher');
                        if (Array.isArray(createdLeads)) {
                            createdLeads.forEach(l => n8nEventPublisher.publish('lead.created', l));
                        }
                    } catch (e) {}
                }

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
            const response = await googlemapsService.exportResults(req.params.jobId);
            res.setHeader('Content-Disposition', `attachment; filename=googlemaps_results_${req.params.jobId}.csv`);
            res.setHeader('Content-Type', 'text/csv');
            response.data.pipe(res);
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    handleWebhook: async (req, res) => {
        try {
            const { jobId, data } = req.body;
            console.log(`[Webhook] Syncing ${data.length} leads for job ${jobId}`);

            if (data && data.length > 0) {
                const leadsToSave = data.map(place => ({
                    source: 'GoogleMaps',
                    jobId: jobId,
                    businessName: place['title'],
                    phone: place['phoneUnformatted'],
                    website: place['website'],
                    hasWebsite: !!place['website'],
                    address: place['address'],
                    rating: place['totalScore'] ? place['totalScore'].toString() : null,
                    category: place['categoryName'],
                    city: place['city'],
                    postalCode: place['postalCode'],
                    totalScore: place['totalScore'],
                    reviewsCount: place['reviewsCount'],
                    latitude: place['latitude'],
                    longitude: place['longitude'],
                    openingHours: place['openingHours'],
                    permanentlyClosed: place['permanentlyClosed'],
                    temporarilyClosed: place['temporarilyClosed'],
                    sourceUrl: place['url'],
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
                    console.log(`[Webhook] Saving ${filteredLeads.length} new leads (Skipped ${leadsToSave.length - filteredLeads.length} duplicates)`);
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
            console.error('[Webhook Error]', error.message);
            res.status(500).json({ success: false, error: error.message });
        }
    }
};

module.exports = googlemapsController;

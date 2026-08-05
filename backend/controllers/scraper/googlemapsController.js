const googlemapsService = require('../../services/scraper/googlemapsService');
const ScrapeJob = require('../../models/ScrapeJob');
const ScrapedLead = require('../../models/ScrapedLead');
const RawLeadPool = require('../../models/RawLeadPool');
const apiKeyController = require('./apiKeyController');

const generateDedupeKey = (place) => {
    const city = (place.city || place.location || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '') || 'nocity';
    const phone = (place.phone || place.phoneUnformatted || '').replace(/[^0-9]/g, '') || 'nophone';
    const rating = place.rating ? place.rating.toString().trim() : (place.totalScore ? place.totalScore.toString().trim() : '0');
    const reviews = (place.reviewsCount !== undefined && place.reviewsCount !== null) ? place.reviewsCount.toString().trim() : '0';
    
    let domain = 'nodomain';
    const rawUrl = place.website || (place.email && place.email.includes('@') ? place.email.split('@')[1] : '');
    if (rawUrl) {
        domain = rawUrl
            .toLowerCase()
            .replace(/^https?:\/\//i, '')
            .replace(/^www\./i, '')
            .split('/')[0]
            .replace(/[^a-z0-9]/g, '');
    }

    return `${city}_${phone}_${rating}_${reviews}_${domain}`;
};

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

            // Sync raw leads into RawLeadPool (Storage Room) for 24/7 Pipeline Worker
            if (result.data && result.data.length > 0) {
                const leadPipelineQueueWorker = require('../../workers/leadPipelineQueueWorker');
                const cleanJobId = (req.params.jobId && req.params.jobId.startsWith('PIPE_'))
                    ? req.params.jobId
                    : await leadPipelineQueueWorker.generatePipelineId('PIPE');

                const rawLeadsToSave = result.data.map(place => ({
                    jobId: cleanJobId,
                    source: 'GoogleMaps',
                    businessName: place['businessName'] || place['title'] || 'Business',
                    city: place['city'] || req.body?.city || 'Unknown',
                    phone: place['phone'] || place['phoneUnformatted'] || null,
                    website: place['website'] || null,
                    hasWebsite: place['hasWebsite'] ?? Boolean(place['website'] && place['website'] !== 'N/A'),
                    email: place['email'] || place['emailAddress'] || place['mail'] || null,
                    address: place['address'] || null,
                    rating: place['rating'] ? place['rating'].toString() : (place['totalScore'] ? place['totalScore'].toString() : null),
                    reviewsCount: place['reviewsCount'] || 0,
                    categoryName: place['categoryName'] || place['category'] || null,
                    gmapsUrl: place['gmapsUrl'] || place['url'] || null,
                    dedupeKey: generateDedupeKey(place),
                    status: 'pending'
                }));

                const filteredRawLeads = [];
                for (const lead of rawLeadsToSave) {
                    const existsInPool = await RawLeadPool.findOne({ dedupeKey: lead.dedupeKey }).lean();
                    const existsInCrm = await ScrapedLead.findOne({ dedupeKey: lead.dedupeKey }).lean();
                    if (!existsInPool && !existsInCrm) {
                        filteredRawLeads.push(lead);
                    }
                }

                if (filteredRawLeads.length > 0) {
                    await RawLeadPool.insertMany(filteredRawLeads, { ordered: false }).catch(() => []);
                    console.log(`📦 [Storage Room] Deposited ${filteredRawLeads.length} new raw lead(s) via DedupeKey into RawLeadPool (Job ID: ${req.params.jobId})`);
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
            console.log(`[Webhook] Received ${data.length} raw leads for job ${jobId}`);

            if (data && data.length > 0) {
                const leadPipelineQueueWorker = require('../../workers/leadPipelineQueueWorker');
                const cleanJobId = (jobId && jobId.startsWith('PIPE_'))
                    ? jobId
                    : await leadPipelineQueueWorker.generatePipelineId('PIPE');

                const rawLeadsToSave = data.map(place => ({
                    jobId: cleanJobId,
                    source: 'GoogleMaps',
                    businessName: place['title'] || place['businessName'] || 'Business',
                    city: place['city'] || 'Unknown',
                    phone: place['phoneUnformatted'] || place['phone'] || null,
                    website: place['website'] || null,
                    hasWebsite: Boolean(place['website'] && place['website'] !== 'N/A'),
                    email: place['email'] || place['emailAddress'] || place['mail'] || null,
                    address: place['address'] || null,
                    rating: place['totalScore'] ? place['totalScore'].toString() : null,
                    reviewsCount: place['reviewsCount'] || 0,
                    categoryName: place['categoryName'] || place['category'] || null,
                    gmapsUrl: place['url'] || place['gmapsUrl'] || null,
                    dedupeKey: generateDedupeKey(place),
                    status: 'pending'
                }));

                const filteredRawLeads = [];
                for (const lead of rawLeadsToSave) {
                    const existsInPool = await RawLeadPool.findOne({ dedupeKey: lead.dedupeKey }).lean();
                    const existsInCrm = await ScrapedLead.findOne({ dedupeKey: lead.dedupeKey }).lean();
                    if (!existsInPool && !existsInCrm) {
                        filteredRawLeads.push(lead);
                    }
                }

                if (filteredRawLeads.length > 0) {
                    await RawLeadPool.insertMany(filteredRawLeads, { ordered: false }).catch(() => []);
                    console.log(`📦 [Storage Room Webhook] Deposited ${filteredRawLeads.length} new raw lead(s) via DedupeKey into RawLeadPool (Job ID: ${jobId})`);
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

const googlemapsService = require('../services/googlemapsService');
const ScrapeJob = require('../models/ScrapeJob');
const ScrapedLead = require('../models/ScrapedLead');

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
            const statusCode = error.response ? error.response.status : 500;
            const message = error.response ? error.response.data.error || error.message : error.message;
            res.status(statusCode).json({ success: false, error: message });
        }
    },
    getStatus: async (req, res, next) => {
        try {
            const result = await googlemapsService.getStatus(req.params.jobId);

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
            const result = await googlemapsService.getResults(req.params.jobId);

            // If results exist, sync to DB
            if (result.data && result.data.length > 0) {
                const leadsToSave = result.data.map(place => ({
                    source: 'GoogleMaps',
                    jobId: req.params.jobId,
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
                    sourceUrl: place['url']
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
                    await ScrapedLead.insertMany(filteredLeads, { ordered: false }).catch(() => {});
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
                    sourceUrl: place['url']
                }));

                // Duplicate Check: Filter out leads that already exist in DB
                const filteredLeads = [];
                for (const lead of leadsToSave) {
                    // Only check if business name exists with the same phone or same address
                    const duplicate = await ScrapedLead.findOne({
                        businessName: lead.businessName,
                        $or: [
                            { phone: lead.phone },
                            { address: lead.address }
                        ]
                    });
                    
                    if (!duplicate) {
                        filteredLeads.push(lead);
                    }
                }

                if (filteredLeads.length > 0) {
                    console.log(`[Webhook] Saving ${filteredLeads.length} new leads (Skipped ${leadsToSave.length - filteredLeads.length} duplicates)`);
                    await ScrapedLead.insertMany(filteredLeads, { ordered: false }).catch(() => {});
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

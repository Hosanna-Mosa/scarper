const RawLeadPool = require('../../models/RawLeadPool');
const ScrapedLead = require('../../models/ScrapedLead');
const scrapeNotifierService = require('../../services/notifier/scrapeNotifierService');

const generateDedupeKey = (place, cityOverride) => {
    const city = (place.city || place.location || cityOverride || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '') || 'nocity';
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

const batchScrapeController = {
    handleBatchStream: async (req, res) => {
        try {
            const { jobId, business, city, leadsBatch, isComplete } = req.body;
            if (!jobId || !Array.isArray(leadsBatch)) {
                return res.status(400).json({ success: false, message: 'Invalid batch payload.' });
            }

            console.log(`📥 [Batch Stream] Received batch of ${leadsBatch.length} leads for Job ${jobId} (${city})`);

            let savedCount = 0;
            let duplicateCount = 0;

            for (const lead of leadsBatch) {
                if (!lead.businessName && !lead.title) continue;

                const dedupeKey = generateDedupeKey(lead, city);

                // Check duplicate in RawLeadPool or ScrapedLead
                const existingInPool = await RawLeadPool.findOne({ dedupeKey }).lean();
                const existingInCrm = await ScrapedLead.findOne({ dedupeKey }).lean();

                if (existingInPool || existingInCrm) {
                    duplicateCount++;
                    continue;
                }

                await RawLeadPool.create({
                    jobId,
                    source: 'GoogleMaps',
                    businessName: lead.businessName || lead.title,
                    city: city || lead.city || 'Unknown',
                    phone: lead.phone || null,
                    website: lead.website || null,
                    hasWebsite: Boolean(lead.website && lead.website !== 'N/A'),
                    email: lead.email || null,
                    address: lead.address || null,
                    rating: lead.rating ? lead.rating.toString() : null,
                    reviewsCount: lead.reviewsCount || 0,
                    categoryName: lead.categoryName || business || null,
                    gmapsUrl: lead.gmapsUrl || null,
                    dedupeKey,
                    status: 'pending'
                });
                savedCount++;
            }

            console.log(`✅ [Batch Stream Saved] ${savedCount} new raw leads stored in RawLeadPool (Skipped ${duplicateCount} duplicates)`);

            // If full city scrape is completed, send Admin Completion Email
            if (isComplete) {
                const totalPoolLeads = await RawLeadPool.countDocuments({ jobId });
                const phoneCount = await RawLeadPool.countDocuments({ jobId, phone: { $ne: null } });
                const websiteCount = await RawLeadPool.countDocuments({ jobId, website: { $ne: null } });

                scrapeNotifierService.sendScrapeCompletionEmail({
                    jobId,
                    business,
                    city,
                    totalLeads: totalPoolLeads,
                    phoneCount,
                    websiteCount
                }).catch(err => console.warn(`[Notifier Email Async Warning]`, err.message));
            }

            res.json({
                success: true,
                savedCount,
                duplicateCount
            });
        } catch (error) {
            console.error('[batchScrapeController Error]', error.message);
            res.status(500).json({ success: false, message: error.message });
        }
    }
};

module.exports = batchScrapeController;

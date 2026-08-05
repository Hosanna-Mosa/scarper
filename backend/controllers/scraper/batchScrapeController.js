const RawLeadPool = require('../../models/RawLeadPool');
const scrapeNotifierService = require('../../services/notifier/scrapeNotifierService');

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
                if (!lead.businessName) continue;

                // Check duplicate in RawLeadPool
                const existingInPool = await RawLeadPool.findOne({
                    city: city || lead.city,
                    businessName: lead.businessName,
                    $or: [
                        { phone: lead.phone },
                        { address: lead.address }
                    ]
                }).lean();

                if (existingInPool) {
                    duplicateCount++;
                    continue;
                }

                await RawLeadPool.create({
                    jobId,
                    source: 'GoogleMaps',
                    businessName: lead.businessName,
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

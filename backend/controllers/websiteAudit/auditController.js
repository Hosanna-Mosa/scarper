const auditService = require('../../services/audit/auditService');
const ScrapedLead = require('../../models/ScrapedLead');
const WebsiteAudit = require('../../models/WebsiteAudit');

const auditController = {
    triggerAudit: async (req, res) => {
        try {
            const { id } = req.params;
            const lead = await ScrapedLead.findById(id);
            if (!lead) return res.status(404).json({ success: false, message: 'Lead not found' });
            if (!lead.website) return res.status(400).json({ success: false, message: 'Lead has no website' });

            // Update status to Auditing immediately to prevent double triggers
            lead.auditStatus = 'Auditing';
            await lead.save();

            // Run audit asynchronously in the background so API returns instantly
            auditService.performAudit(id)
                .then(() => {
                    console.log(`[Audit Controller] Audit completed successfully for lead ${id}`);
                    try {
                        const n8nEventPublisher = require('../../services/n8n/n8nEventPublisher');
                        n8nEventPublisher.publish('website.audit.completed', { leadId: id });
                    } catch (e) {}
                })
                .catch(async (err) => {
                    console.error(`[Audit Controller] Audit failed for lead ${id}:`, err.message);
                    await ScrapedLead.findByIdAndUpdate(id, { auditStatus: 'Failed' });
                });

            res.json({ success: true, message: 'Audit started successfully', auditStatus: 'Auditing' });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    getAudit: async (req, res) => {
        try {
            const { id } = req.params;
            const audit = await WebsiteAudit.findOne({ leadId: id });
            if (!audit) {
                return res.status(404).json({ success: false, message: 'No audit report found for this lead' });
            }

            res.json({ success: true, data: audit });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    }
};

module.exports = auditController;

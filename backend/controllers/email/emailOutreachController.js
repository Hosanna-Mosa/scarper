const EmailOutreachDraft = require('../../models/EmailOutreachDraft');
const OutreachHistory = require('../../models/OutreachHistory');
const ScrapedLead = require('../../models/ScrapedLead');
const AiEmailTemplate = require('../../models/AiEmailTemplate');

const emailOutreachController = {
    // 1. GET /api/email-outreach/stats
    getStats: async (req, res) => {
        try {
            const draftCount = await EmailOutreachDraft.countDocuments({ status: 'draft' });
            const readyCount = await EmailOutreachDraft.countDocuments({ status: 'ready' });
            const archivedCount = await EmailOutreachDraft.countDocuments({ status: 'archived' });
            const templateCount = await AiEmailTemplate.countDocuments();

            // Count leads with valid email or prepared outreach drafts
            const recipientsReadyCount = await ScrapedLead.countDocuments({
                isImported: true,
                email: { $exists: true, $ne: '' }
            });

            const recentlyEdited = await EmailOutreachDraft.find()
                .populate('leadId', 'businessName category email city address')
                .sort({ updatedAt: -1 })
                .limit(5)
                .lean();

            res.json({
                success: true,
                data: {
                    draftCount,
                    readyCount,
                    archivedCount,
                    templateCount,
                    recipientsReadyCount,
                    totalDrafts: draftCount + readyCount + archivedCount,
                    recentlyEdited
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 2. GET /api/email-outreach/drafts
    getDrafts: async (req, res) => {
        try {
            const { search, status, label, page = 1, limit = 20, sort = '-updatedAt' } = req.query;
            const query = {};

            if (status) query.status = status;
            if (label) query.labels = label;
            if (search) {
                query.$or = [
                    { subject: { $regex: search, $options: 'i' } },
                    { body: { $regex: search, $options: 'i' } },
                    { businessName: { $regex: search, $options: 'i' } },
                    { recipientEmail: { $regex: search, $options: 'i' } }
                ];
            }

            const skip = (Number(page) - 1) * Number(limit);
            const total = await EmailOutreachDraft.countDocuments(query);
            const drafts = await EmailOutreachDraft.find(query)
                .populate('leadId', 'businessName category email phone city website rating')
                .sort(sort)
                .skip(skip)
                .limit(Number(limit))
                .lean();

            res.json({
                success: true,
                data: drafts,
                pagination: {
                    total,
                    page: Number(page),
                    pages: Math.ceil(total / Number(limit))
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 3. GET /api/email-outreach/drafts/:id
    getDraftById: async (req, res) => {
        try {
            const draft = await EmailOutreachDraft.findById(req.params.id)
                .populate('leadId')
                .lean();
            if (!draft) return res.status(404).json({ success: false, message: 'Outreach draft not found' });
            res.json({ success: true, data: draft });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 4. POST /api/email-outreach/drafts
    createDraft: async (req, res) => {
        try {
            const draft = await EmailOutreachDraft.create(req.body);

            try {
                const n8nEventPublisher = require('../../services/n8n/n8nEventPublisher');
                n8nEventPublisher.publish('campaign.created', draft);
            } catch (e) {}

            await OutreachHistory.create({
                draftId: draft._id,
                leadId: draft.leadId,
                action: 'CREATED',
                templateUsed: draft.templateUsed || 'Custom',
                details: `Draft created for ${draft.businessName || 'Business'}`
            });
            res.json({ success: true, message: 'Outreach draft created', data: draft });
        } catch (error) {
            res.status(400).json({ success: false, message: error.message });
        }
    },

    // 5. PUT /api/email-outreach/drafts/:id
    updateDraft: async (req, res) => {
        try {
            const draft = await EmailOutreachDraft.findByIdAndUpdate(
                req.params.id,
                { $set: req.body, $inc: { version: 1 } },
                { new: true }
            );
            if (!draft) return res.status(404).json({ success: false, message: 'Draft not found' });

            await OutreachHistory.create({
                draftId: draft._id,
                leadId: draft.leadId,
                action: 'EDITED',
                templateUsed: draft.templateUsed || 'Custom',
                details: `Updated draft subject/body. New status: ${draft.status}`
            });

            res.json({ success: true, message: 'Draft updated', data: draft });
        } catch (error) {
            res.status(400).json({ success: false, message: error.message });
        }
    },

    // 6. DELETE /api/email-outreach/drafts/:id
    deleteDraft: async (req, res) => {
        try {
            const draft = await EmailOutreachDraft.findByIdAndDelete(req.params.id);
            if (draft) {
                await OutreachHistory.create({
                    draftId: draft._id,
                    leadId: draft.leadId,
                    action: 'DELETED',
                    details: `Deleted draft for ${draft.businessName}`
                });
            }
            res.json({ success: true, message: 'Draft deleted' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 7. POST /api/email-outreach/drafts/bulk-action
    bulkAction: async (req, res) => {
        try {
            const { draftIds, action, targetStatus, labels } = req.body;
            if (!Array.isArray(draftIds) || draftIds.length === 0) {
                return res.status(400).json({ success: false, message: 'No draft IDs provided' });
            }

            if (action === 'delete') {
                await EmailOutreachDraft.deleteMany({ _id: { $in: draftIds } });
                return res.json({ success: true, message: `${draftIds.length} drafts deleted` });
            }

            if (action === 'updateStatus' && targetStatus) {
                await EmailOutreachDraft.updateMany(
                    { _id: { $in: draftIds } },
                    { $set: { status: targetStatus } }
                );
                return res.json({ success: true, message: `${draftIds.length} drafts set to ${targetStatus}` });
            }

            if (action === 'addLabels' && Array.isArray(labels)) {
                await EmailOutreachDraft.updateMany(
                    { _id: { $in: draftIds } },
                    { $addToSet: { labels: { $each: labels } } }
                );
                return res.json({ success: true, message: `Labels added to ${draftIds.length} drafts` });
            }

            res.status(400).json({ success: false, message: 'Invalid bulk action specified' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 8. POST /api/email-outreach/drafts/bulk-prepare
    bulkPrepareDrafts: async (req, res) => {
        try {
            const {
                leadIds = [],
                templateId,
                subjectPattern,
                bodyPattern,
                offer = 'Free website audit & local growth consultation',
                cta = 'Reply to schedule a quick 10-minute demo call',
                labels = ['Prepared Bulk Outreach']
            } = req.body;

            let resolvedSubject = subjectPattern;
            let resolvedBody = bodyPattern;
            let templateTitle = 'Custom Bulk Template';

            if (templateId) {
                const tmpl = await AiEmailTemplate.findById(templateId);
                if (tmpl) {
                    resolvedSubject = tmpl.subjectPattern;
                    resolvedBody = tmpl.bodyPattern;
                    templateTitle = tmpl.title;
                }
            }

            if (!resolvedSubject || !resolvedBody) {
                return res.status(400).json({
                    success: false,
                    message: 'Subject pattern and Body pattern are required for bulk email preparation.'
                });
            }

            const leads = await ScrapedLead.find({ _id: { $in: leadIds } }).lean();
            const createdDrafts = [];

            for (const lead of leads) {
                const businessName = lead.businessName || 'Valued Business';
                const ownerName = lead.contactPerson || lead.ownerName || 'Business Manager';
                const category = lead.category || 'Local Service Provider';
                const city = lead.city || lead.address || 'Local Region';
                const website = lead.website || 'N/A';

                // Variable substitution helper
                const mergeVars = (text) => {
                    return text
                        .replace(/\{\{business_name\}\}/gi, businessName)
                        .replace(/\{\{owner_name\}\}/gi, ownerName)
                        .replace(/\{\{category\}\}/gi, category)
                        .replace(/\{\{city\}\}/gi, city)
                        .replace(/\{\{website\}\}/gi, website)
                        .replace(/\{\{offer\}\}/gi, offer)
                        .replace(/\{\{cta\}\}/gi, cta);
                };

                const mergedSubject = mergeVars(resolvedSubject);
                const mergedBody = mergeVars(resolvedBody);

                // Upsert or create draft for this lead
                const draft = await EmailOutreachDraft.create({
                    leadId: lead._id,
                    businessName,
                    recipientEmail: lead.email || '',
                    recipientName: ownerName,
                    subject: mergedSubject,
                    body: mergedBody,
                    status: 'ready', // Prepared & ready for SMTP sending
                    labels,
                    templateUsed: templateTitle,
                    mergedVariables: {
                        business_name: businessName,
                        owner_name: ownerName,
                        category,
                        city,
                        website,
                        offer,
                        cta
                    }
                });

                await OutreachHistory.create({
                    draftId: draft._id,
                    leadId: lead._id,
                    action: 'BULK_PREPARED',
                    templateUsed: templateTitle,
                    details: `Bulk email prepared for ${businessName} with merged variables.`
                });

                createdDrafts.push(draft);
            }

            res.json({
                success: true,
                message: `Successfully prepared ${createdDrafts.length} outreach emails into READY status.`,
                count: createdDrafts.length,
                data: createdDrafts
            });

        } catch (error) {
            console.error('[Bulk Prepare Error]', error);
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 9. GET /api/email-outreach/recipients
    getRecipients: async (req, res) => {
        try {
            const { search, hasEmail } = req.query;
            const query = {};
            if (req.query.isImported !== undefined) {
                query.isImported = req.query.isImported === 'true';
            }

            if (hasEmail === 'true') {
                query.email = { $exists: true, $ne: '' };
            }

            if (search) {
                query.$or = [
                    { businessName: { $regex: search, $options: 'i' } },
                    { category: { $regex: search, $options: 'i' } },
                    { email: { $regex: search, $options: 'i' } }
                ];
            }

            const leads = await ScrapedLead.find(query)
                .select('_id businessName category email phone website city address rating')
                .limit(100)
                .lean();

            res.json({ success: true, data: leads });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 10. GET /api/email-outreach/history
    getHistory: async (req, res) => {
        try {
            const history = await OutreachHistory.find()
                .populate('leadId', 'businessName category email')
                .populate('draftId', 'subject status')
                .sort({ createdAt: -1 })
                .limit(50)
                .lean();

            res.json({ success: true, data: history });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
};

module.exports = emailOutreachController;

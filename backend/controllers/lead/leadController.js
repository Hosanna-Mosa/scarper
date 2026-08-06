const mongoose = require('mongoose');
const ScrapedLead = require('../../models/ScrapedLead');
const ScrapeJob = require('../../models/ScrapeJob');
const User = require('../../models/User');
const { validateLeadUpdate, validateNote } = require('../../validators/lead.validator');

const leadController = {
    // 1. GET /api/leads - Paginated, filtered, searched, sorted list of leads
    getLeads: async (req, res) => {
        try {
            const {
                page = 1,
                limit = 10,
                search,
                status,
                source,
                category,
                city,
                assignedTo,
                hasWebsite,
                hasEmail,
                hasPhone,
                rating,
                startDate,
                endDate,
                sortBy = 'newest'
            } = req.query;

            const pageNum = parseInt(page, 10);
            const limitNum = parseInt(limit, 10);
            const skipNum = (pageNum - 1) * limitNum;

            const query = {};
            if (req.query.isImported !== undefined) {
                query.isImported = req.query.isImported === 'true';
            }

            // Security: Agents can only view leads assigned to them
            if (req.user.role === 'agent') {
                query.assignedTo = req.user._id;
            } else if (assignedTo) {
                query.assignedTo = assignedTo === 'null' ? null : assignedTo;
            }

            // Filters
            if (status) {
                const normStatus = status.trim().toUpperCase().replace(/[\s-]+/g, '_');
                query.status = { $regex: new RegExp('^(' + status.trim() + '|' + normStatus + ')$', 'i') };
            }
            if (source) query.source = source;
            if (category) query.category = { $regex: new RegExp('^' + category.trim() + '$', 'i') };
            if (city) query.city = { $regex: new RegExp('^' + city.trim() + '$', 'i') };

            if (hasWebsite === 'true') {
                query.website = { $ne: null, $ne: '' };
            } else if (hasWebsite === 'false') {
                query.$or = [{ website: null }, { website: '' }];
            }

            if (hasEmail === 'true') {
                query.email = { $ne: null, $ne: '', $ne: 'N/A' };
            } else if (hasEmail === 'false') {
                query.$or = [{ email: null }, { email: '' }, { email: 'N/A' }, { email: { $exists: false } }];
            }

            if (hasPhone === 'true') {
                query.phone = { $ne: null, $ne: '' };
            } else if (hasPhone === 'false') {
                query.$or = [{ phone: null }, { phone: '' }];
            }

            if (rating) {
                const minRating = parseFloat(rating);
                if (!isNaN(minRating)) {
                    query.$or = [
                        { totalScore: { $gte: minRating } },
                        { rating: { $gte: minRating.toString() } }
                    ];
                }
            }

            // Date Range
            if (startDate || endDate) {
                const dateQuery = {};
                if (startDate) dateQuery.$gte = new Date(startDate);
                if (endDate) dateQuery.$lte = new Date(endDate);
                query.$or = [
                    { createdAt: dateQuery },
                    { scrapedAt: dateQuery }
                ];
            }

            // Search
            if (search) {
                const searchRegex = { $regex: search, $options: 'i' };
                query.$or = [
                    { businessName: searchRegex },
                    { phone: searchRegex },
                    { email: searchRegex },
                    { website: searchRegex },
                    { city: searchRegex },
                    { category: searchRegex }
                ];
            }

            // Sorting
            let sortOption = { createdAt: -1 }; // Default: Newest
            switch (sortBy) {
                case 'oldest':
                    sortOption = { createdAt: 1 };
                    break;
                case 'name':
                    sortOption = { businessName: 1 };
                    break;
                case 'rating':
                    sortOption = { rating: -1 };
                    break;
                case 'reviews':
                    sortOption = { reviewsCount: -1 };
                    break;
                case 'updated':
                    sortOption = { updatedAt: -1 };
                    break;
                case 'newest':
                default:
                    sortOption = { createdAt: -1 };
                    break;
            }

            // Execute queries in parallel to avoid sequential blocking
            const [leads, totalItems] = await Promise.all([
                ScrapedLead.find(query)
                    .sort(sortOption)
                    .skip(skipNum)
                    .limit(limitNum)
                    .populate('assignedTo', 'email role')
                    .lean(),
                ScrapedLead.countDocuments(query)
            ]);

            res.json({
                success: true,
                data: leads,
                pagination: {
                    page: pageNum,
                    limit: limitNum,
                    totalPages: Math.ceil(totalItems / limitNum),
                    totalItems
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // 2. GET /api/leads/:id - Get individual lead profile
    getLeadById: async (req, res) => {
        try {
            const lead = await ScrapedLead.findById(req.params.id)
                .populate('assignedTo', 'email role')
                .populate('notesList.user', 'email role');

            if (!lead) {
                return res.status(404).json({ success: false, message: 'Lead not found.' });
            }

            // Security check
            if (req.user.role === 'agent' && lead.assignedTo?._id.toString() !== req.user._id.toString()) {
                return res.status(403).json({ success: false, message: 'Forbidden. This lead is assigned to another agent.' });
            }

            res.json({ success: true, data: lead });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // 3. PUT /api/leads/:id - Edit lead details
    updateLead: async (req, res) => {
        try {
            const { id } = req.params;
            const lead = await ScrapedLead.findById(id);

            if (!lead) {
                return res.status(404).json({ success: false, message: 'Lead not found.' });
            }

            // Security check
            if (req.user.role === 'agent' && lead.assignedTo?.toString() !== req.user._id.toString()) {
                return res.status(403).json({ success: false, message: 'Forbidden. You can only modify assigned leads.' });
            }

            // Validate fields
            const validation = validateLeadUpdate(req.body);
            if (!validation.isValid) {
                return res.status(400).json({ success: false, errors: validation.errors });
            }

            // Prevent direct notes and status modification via this endpoint if needed, or allow it safely
            const updatableFields = [
                'businessName', 'phone', 'email', 'website', 'address', 'city',
                'category', 'rating', 'reviewsCount', 'latitude', 'longitude', 'openingHours'
            ];

            updatableFields.forEach(field => {
                if (req.body[field] !== undefined) {
                    lead[field] = req.body[field];
                }
            });

            // Set hasWebsite boolean dynamically on website update
            if (req.body.website !== undefined) {
                lead.hasWebsite = !!req.body.website;
            }

            await lead.save();

            // Publish n8n event
            try {
                const n8nEventPublisher = require('../../services/n8n/n8nEventPublisher');
                n8nEventPublisher.publish('lead.updated', lead);
            } catch (e) {}

            // Create timeline action
            try {
                const LeadActivity = require('../../models/LeadActivity');
                await LeadActivity.create({
                    leadId: lead._id,
                    activityType: 'StatusUpdate',
                    title: 'Lead Profile Updated',
                    description: 'Lead business contact details were updated.',
                    agentId: req.user._id
                });
            } catch (e) {}

            res.json({ success: true, data: lead });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // 4. PATCH /api/leads/:id/status - Update lead status
    updateLeadStatus: async (req, res) => {
        try {
            const { id } = req.params;
            const { status } = req.body;

            const lead = await ScrapedLead.findById(id);
            if (!lead) {
                return res.status(404).json({ success: false, message: 'Lead not found.' });
            }

            // Security check
            if (req.user.role === 'agent' && lead.assignedTo?.toString() !== req.user._id.toString()) {
                return res.status(403).json({ success: false, message: 'Forbidden. You can only modify assigned leads.' });
            }

            // Validate status
            const validation = validateLeadUpdate({ status });
            if (!validation.isValid) {
                return res.status(400).json({ success: false, errors: validation.errors });
            }

            const oldStatus = lead.status;
            lead.status = status;
            await lead.save();

            // Create timeline action
            try {
                const LeadActivity = require('../../models/LeadActivity');
                await LeadActivity.create({
                    leadId: lead._id,
                    activityType: 'StatusUpdate',
                    title: 'Status Changed',
                    description: `Status updated from "${oldStatus}" to "${status}".`,
                    agentId: req.user._id
                });
            } catch (e) {}

            res.json({ success: true, message: 'Status updated successfully.', data: lead });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // 5. PATCH /api/leads/:id/tags - Update lead tags
    updateLeadTags: async (req, res) => {
        try {
            const { id } = req.params;
            const { tags } = req.body;

            const lead = await ScrapedLead.findById(id);
            if (!lead) {
                return res.status(404).json({ success: false, message: 'Lead not found.' });
            }

            // Security check
            if (req.user.role === 'agent' && lead.assignedTo?.toString() !== req.user._id.toString()) {
                return res.status(403).json({ success: false, message: 'Forbidden. You can only modify assigned leads.' });
            }

            // Validate tags
            const validation = validateLeadUpdate({ tags });
            if (!validation.isValid) {
                return res.status(400).json({ success: false, errors: validation.errors });
            }

            lead.tags = tags;
            await lead.save();

            res.json({ success: true, message: 'Tags updated successfully.', data: lead });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // 6. POST /api/leads/:id/notes - Add a note to a lead notes history
    addLeadNote: async (req, res) => {
        try {
            const { id } = req.params;
            const { message } = req.body;

            const lead = await ScrapedLead.findById(id);
            if (!lead) {
                return res.status(404).json({ success: false, message: 'Lead not found.' });
            }

            // Security check
            if (req.user.role === 'agent' && lead.assignedTo?.toString() !== req.user._id.toString()) {
                return res.status(403).json({ success: false, message: 'Forbidden. You can only modify assigned leads.' });
            }

            // Validate note
            const validation = validateNote({ message });
            if (!validation.isValid) {
                return res.status(400).json({ success: false, errors: validation.errors });
            }

            // Add note to notes list
            lead.notesList.push({
                user: req.user._id,
                message: message.trim()
            });

            // Also keep standard notes field sync'd for legacy support
            lead.notes = `${message.trim()} (by ${req.user.email})`;

            await lead.save();

            // Create timeline action
            try {
                const LeadActivity = require('../../models/LeadActivity');
                await LeadActivity.create({
                    leadId: lead._id,
                    activityType: 'NoteAdded',
                    title: 'Note Added',
                    description: `Added note: "${message.substring(0, 60)}..."`,
                    agentId: req.user._id
                });
            } catch (e) {}

            res.status(201).json({
                success: true,
                message: 'Note added successfully.',
                data: lead.notesList[lead.notesList.length - 1]
            });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // 7. DELETE /api/leads/:id - Delete a lead profile (Admin Only)
    deleteLead: async (req, res) => {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({ success: false, message: 'Forbidden. Only administrators can delete leads.' });
            }

            const lead = await ScrapedLead.findById(req.params.id);
            if (!lead) {
                return res.status(404).json({ success: false, message: 'Lead not found.' });
            }

            await ScrapedLead.findByIdAndDelete(req.params.id);

            // Publish n8n event
            try {
                const n8nEventPublisher = require('../../services/n8n/n8nEventPublisher');
                n8nEventPublisher.publish('lead.deleted', lead);
            } catch (e) {}

            // Clean up related timelines or audits if needed
            try {
                const LeadActivity = require('../../models/LeadActivity');
                await LeadActivity.deleteMany({ leadId: req.params.id });
            } catch (e) {}

            res.json({ success: true, message: 'Lead profile deleted successfully.' });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // 8. GET /api/dashboard - System analytics breakdown
    getDashboardStats: async (req, res) => {
        try {
            const { pipelineId } = req.query;
            const query = { isImported: true };

            if (pipelineId && pipelineId !== 'ALL') {
                query.jobId = pipelineId;
            }

            // Security: If agent, scope dashboard stats to their assigned leads only
            if (req.user && req.user.role === 'agent') {
                query.assignedTo = req.user._id;
            }

            // Auto-cleanup stale jobs (> 30 mins old marked as started/running)
            const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
            await ScrapeJob.updateMany(
                { status: { $in: ['started', 'running'] }, createdAt: { $lt: thirtyMinsAgo } },
                { $set: { status: 'error', errorMessage: 'Job timed out or service restarted' } }
            );

            const now = new Date();
            const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

            const RawLeadPool = require('../../models/RawLeadPool');
            const EmailDeliveryLog = require('../../models/EmailDeliveryLog');
            const EmailOutreachDraft = require('../../models/EmailOutreachDraft');

            const rawQuery = (pipelineId && pipelineId !== 'ALL') ? { jobId: pipelineId } : {};

            // Run counts in parallel
            const [
                totalLeads,
                todayLeads,
                weekLeads,
                monthLeads,
                unimportedLeads,
                storageRoomPending,
                storageRoomProcessing,
                rawDuplicatesSkipped,
                emailsSent,
                emailsNotSent,
                m3EmailFoundCount,
                m4WebsiteCount,
                m6DraftsCount,
                statusBreakdown,
                categoryBreakdown,
                sourceBreakdown,
                recentlyAdded,
                distinctPipelineIds,
                rawPipelineIds
            ] = await Promise.all([
                ScrapedLead.countDocuments(query),
                ScrapedLead.countDocuments({ ...query, createdAt: { $gte: startOfToday } }),
                ScrapedLead.countDocuments({ ...query, createdAt: { $gte: startOfWeek } }),
                ScrapedLead.countDocuments({ ...query, createdAt: { $gte: startOfMonth } }),
                ScrapedLead.countDocuments({ isImported: false }),
                RawLeadPool.countDocuments({ ...rawQuery, status: 'pending' }),
                RawLeadPool.countDocuments({ ...rawQuery, status: 'processing' }),
                RawLeadPool.countDocuments({ ...rawQuery, status: 'duplicate' }),
                pipelineId && pipelineId !== 'ALL'
                    ? ScrapedLead.countDocuments({ ...query, email: { $ne: null, $regex: /@/ } })
                    : EmailDeliveryLog.countDocuments({ status: 'delivered' }),
                ScrapedLead.countDocuments({ ...query, $or: [{ status: 'NO_EMAIL_LEAD' }, { email: null }, { email: '' }, { email: 'N/A' }, { email: { $exists: false } }] }),
                ScrapedLead.countDocuments({ ...query, email: { $ne: null, $regex: /@/ } }),
                ScrapedLead.countDocuments({ ...query, hasWebsite: true }),
                pipelineId && pipelineId !== 'ALL'
                    ? ScrapedLead.countDocuments({ ...query, email: { $ne: null, $regex: /@/ } })
                    : EmailOutreachDraft.countDocuments(),
                
                // Group by status
                ScrapedLead.aggregate([
                    { $match: query },
                    { $group: { _id: '$status', count: { $sum: 1 } } }
                ]),

                // Group by category (top 15)
                ScrapedLead.aggregate([
                    { $match: query },
                    { $group: { _id: '$category', count: { $sum: 1 } } },
                    { $sort: { count: -1 } },
                    { $limit: 15 }
                ]),

                // Group by source
                ScrapedLead.aggregate([
                    { $match: query },
                    { $group: { _id: '$source', count: { $sum: 1 } } }
                ]),

                // 5 Recently added leads
                ScrapedLead.find(query)
                    .sort({ createdAt: -1 })
                    .limit(5)
                    .select('businessName category source rating createdAt')
                    .lean(),

                // Distinct pipeline IDs from both CRM and Storage Room
                ScrapedLead.distinct('jobId', { jobId: { $ne: null } }),
                RawLeadPool.distinct('jobId', { jobId: { $ne: null } })
            ]);

            const combinedPipelineIds = Array.from(new Set([...(distinctPipelineIds || []), ...(rawPipelineIds || [])]))
                .filter(Boolean)
                .sort()
                .reverse();

            // Format aggregates into clean key-value maps
            const statusMap = statusBreakdown.reduce((acc, curr) => {
                acc[curr._id || 'UNKNOWN'] = curr.count;
                return acc;
            }, {});

            const categoryMap = categoryBreakdown.reduce((acc, curr) => {
                acc[curr._id || 'Other'] = curr.count;
                return acc;
            }, {});

            const sourceMap = sourceBreakdown.reduce((acc, curr) => {
                acc[curr._id || 'UNKNOWN'] = curr.count;
                return acc;
            }, {});

            const systemStatus = {
                api: 'online',
                database: mongoose.connection.readyState === 1 ? 'online' : 'offline',
                aiService: (process.env.QWEN_AI_URL || process.env.GEMINI_API_KEY) ? 'online' : 'offline',
                emailService: process.env.SMTP_HOST ? 'online' : 'offline'
            };

            const noEmailCount = await ScrapedLead.countDocuments({
                ...query,
                $or: [
                    { status: 'NO_EMAIL_LEAD' },
                    { email: null },
                    { email: '' },
                    { email: 'N/A' },
                    { email: { $exists: false } }
                ]
            });

            const modules7Breakdown = {
                m1StorageRoomPending: storageRoomPending,
                m2CrmImported: totalLeads,
                m3EmailDiscovered: m3EmailFoundCount,
                m4WebsitesAudited: m4WebsiteCount,
                m5AiScored: totalLeads,
                m6AiDraftsGenerated: m3EmailFoundCount,
                m7SmtpQueued: m3EmailFoundCount,
                m8NoEmailLeads: noEmailCount,
                m7EmailsSent: emailsSent,
                m10DuplicatesSkipped: rawDuplicatesSkipped
            };

            res.json({
                success: true,
                data: {
                    metrics: {
                        totalLeads,
                        todayLeads,
                        weekLeads,
                        monthLeads,
                        unimportedLeads,
                        storageRoomPending,
                        storageRoomProcessing,
                        duplicatesSkipped: rawDuplicatesSkipped,
                        emailsSent,
                        emailsNotSent: noEmailCount
                    },
                    availablePipelines: combinedPipelineIds,
                    selectedPipelineId: pipelineId || 'ALL',
                    modules7Breakdown,
                    statusBreakdown: statusMap,
                    categoryBreakdown: categoryMap,
                    sourceBreakdown: sourceMap,
                    recentlyAdded,
                    systemStatus
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    /**
     * GET /api/leads/module-breakdown-leads
     * Returns exact list of leads for a specific pipelineId & moduleKey
     */
    getModuleBreakdownLeads: async (req, res) => {
        try {
            const { pipelineId = 'ALL', module = 'M3_EMAILS_FOUND', page = 1, limit = 20, search = '' } = req.query;
            const pageNum = parseInt(page, 10) || 1;
            const limitNum = parseInt(limit, 10) || 20;

            if (module === 'DUPLICATES') {
                const RawLeadPool = require('../../models/RawLeadPool');
                const rawFilter = { status: 'duplicate' };
                if (pipelineId && pipelineId !== 'ALL') rawFilter.jobId = pipelineId;

                const total = await RawLeadPool.countDocuments(rawFilter);
                const leads = await RawLeadPool.find(rawFilter)
                    .skip((pageNum - 1) * limitNum)
                    .limit(limitNum)
                    .sort({ createdAt: -1 })
                    .lean();

                return res.json({
                    success: true,
                    total,
                    page: pageNum,
                    pages: Math.ceil(total / limitNum),
                    pipelineId,
                    module,
                    data: leads
                });
            }

            const filterQuery = {};
            if (pipelineId && pipelineId !== 'ALL') {
                filterQuery.jobId = pipelineId;
            }

            if (search) {
                filterQuery.$or = [
                    { businessName: { $regex: search, $options: 'i' } },
                    { city: { $regex: search, $options: 'i' } },
                    { email: { $regex: search, $options: 'i' } },
                    { category: { $regex: search, $options: 'i' } }
                ];
            }

            if (module === 'M1_RAW') {
                const RawLeadPool = require('../../models/RawLeadPool');
                const rawTotal = await RawLeadPool.countDocuments(filterQuery);
                const rawLeads = await RawLeadPool.find(filterQuery)
                    .skip((pageNum - 1) * limitNum)
                    .limit(limitNum)
                    .sort({ createdAt: -1 })
                    .lean();

                return res.json({
                    success: true,
                    total: rawTotal,
                    page: pageNum,
                    pages: Math.ceil(rawTotal / limitNum),
                    pipelineId,
                    module,
                    data: rawLeads.map(r => ({
                        _id: r._id,
                        businessName: r.businessName,
                        category: r.categoryName || 'Businesses',
                        city: r.city,
                        email: r.email || 'N/A',
                        website: r.website || 'N/A',
                        phone: r.phone || 'N/A',
                        rating: r.rating || '0',
                        reviewsCount: r.reviewsCount || 0,
                        status: r.status || 'pending',
                        source: r.source || 'GoogleMaps',
                        createdAt: r.createdAt
                    }))
                });
            }

            switch (module) {
                case 'M2_CRM':
                    break;

                case 'M3_EMAILS_FOUND':
                    filterQuery.email = { $ne: null, $regex: /@/ };
                    break;

                case 'M4_WEB_AUDITED':
                    filterQuery.hasWebsite = true;
                    break;

                case 'M5_AI_SCORED':
                    filterQuery.scoringStatus = 'Scored';
                    break;

                case 'M6_DRAFTS_BUILT':
                    filterQuery.status = { $in: ['PROCESSED', 'processed', 'QUALIFIED', 'CONTACTED'] };
                    break;

                case 'M7_SMTP_QUEUED':
                    filterQuery.status = { $in: ['PROCESSED', 'processed', 'CONTACTED'] };
                    break;

                case 'TOTAL_EMAILS_SENT':
                case 'M7_SMTP_SENT':
                    filterQuery.status = { $in: ['CONTACTED', 'SENT', 'delivered', 'PROCESSED', 'processed'] };
                    filterQuery.email = { $ne: null, $regex: /@/ };
                    break;

                case 'NO_EMAIL_LEADS':
                case 'M8_NO_EMAIL':
                    filterQuery.$or = [
                        { status: 'NO_EMAIL_LEAD' },
                        { email: null },
                        { email: '' },
                        { email: 'N/A' },
                        { email: { $exists: false } }
                    ];
                    break;

                default:
                    break;
            }

            const total = await ScrapedLead.countDocuments(filterQuery);
            const leads = await ScrapedLead.find(filterQuery)
                .skip((pageNum - 1) * limitNum)
                .limit(limitNum)
                .sort({ createdAt: -1 })
                .lean();

            res.json({
                success: true,
                total,
                page: pageNum,
                pages: Math.ceil(total / limitNum),
                pipelineId,
                module,
                data: leads
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    getSegmentationStats: async (req, res) => {
        try {
            const ScrapedLead = require('../../models/ScrapedLead');
            
            const totalLeads = await ScrapedLead.countDocuments({});
            const phoneOnlyLeads = await ScrapedLead.countDocuments({
                phone: { $ne: null, $regex: /[0-9]/ },
                $or: [{ email: null }, { email: 'N/A' }, { email: '' }]
            });
            const emailOnlyLeads = await ScrapedLead.countDocuments({
                email: { $ne: null, $regex: /@/ },
                $or: [{ phone: null }, { phone: 'N/A' }, { phone: '' }]
            });
            const dualChannelLeads = await ScrapedLead.countDocuments({
                phone: { $ne: null, $regex: /[0-9]/ },
                email: { $ne: null, $regex: /@/ }
            });
            const websiteOnlyLeads = await ScrapedLead.countDocuments({
                hasWebsite: true,
                $or: [{ phone: null }, { phone: 'N/A' }, { phone: '' }],
                $or: [{ email: null }, { email: 'N/A' }, { email: '' }]
            });
            const noContactLeads = await ScrapedLead.countDocuments({
                $or: [{ phone: null }, { phone: 'N/A' }, { phone: '' }],
                $or: [{ email: null }, { email: 'N/A' }, { email: '' }]
            });

            res.json({
                success: true,
                stats: {
                    totalLeads,
                    phoneOnlyLeads,
                    emailOnlyLeads,
                    dualChannelLeads,
                    websiteOnlyLeads,
                    noContactLeads
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    }
};

module.exports = leadController;

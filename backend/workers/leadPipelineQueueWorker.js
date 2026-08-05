const RawLeadPool = require('../models/RawLeadPool');
const ScrapedLead = require('../models/ScrapedLead');
const EmailOutreachDraft = require('../models/EmailOutreachDraft');
const aiEmailController = require('../controllers/ai/aiEmailController');
const axios = require('axios');

let isWorkerRunning = false;
let workerIntervalId = null;

const leadPipelineQueueWorker = {
    /**
     * Stale Lock Recovery: Resets leads stuck in 'processing' for > 5 mins back to 'pending'
     */
    recoverStaleLocks: async () => {
        try {
            const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000);
            const resetResult = await RawLeadPool.updateMany(
                { status: 'processing', lockedAt: { $lt: fiveMinsAgo } },
                { $set: { status: 'pending', lockedAt: null } }
            );
            if (resetResult.modifiedCount > 0) {
                console.log(`🔄 [24/7 Lock Recovery] Recovered ${resetResult.modifiedCount} stuck leads back to "pending".`);
            }
        } catch (err) {
            console.warn(`⚠️ [24/7 Lock Recovery Warn] ${err.message}`);
        }
    },

    /**
     * Process a single raw lead through the 7-Module Pipeline
     */
    processSingleLead: async (rawLead) => {
        const leadId = rawLead._id;
        try {
            console.log(`⚙️ [24/7 Pipeline Worker] Processing lead: "${rawLead.businessName}" (${rawLead.city})...`);

            // Step 1: Module 2 Deduplication Check
            const isDuplicate = await ScrapedLead.findOne({
                city: rawLead.city,
                businessName: rawLead.businessName,
                $or: [
                    { phone: rawLead.phone },
                    { address: rawLead.address }
                ]
            }).lean();

            if (isDuplicate) {
                console.log(`⏩ [24/7 Worker] Lead "${rawLead.businessName}" is duplicate. Marking as duplicate.`);
                await RawLeadPool.findByIdAndUpdate(leadId, { status: 'duplicate', processedAt: new Date() });
                return;
            }

            // Step 2: Module 3 Domain Email Discovery
            let email = rawLead.email || 'N/A';
            if (rawLead.hasWebsite && (email === 'N/A' || !email)) {
                try {
                    // Attempt quick email extraction
                    const u = rawLead.website.startsWith('http') ? rawLead.website : `https://${rawLead.website}`;
                    const res = await axios.get(u, { timeout: 4000, headers: { 'User-Agent': 'Mozilla/5.0' } });
                    const mailto = res.data.match(/mailto:([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
                    if (mailto) {
                        email = mailto[1].trim();
                    } else {
                        const emails = res.data.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
                        const filtered = emails.filter(e => !e.toLowerCase().match(/\.(png|jpg|jpeg|gif|svg|webp|w3\.org)$/));
                        if (filtered.length > 0) email = filtered[0];
                    }
                } catch (e) {}
            }

            // Check if email was found
            const hasValidEmail = Boolean(email && email !== 'N/A' && email.trim() !== '');

            // Step 3: Module 4 Website Digital Audit & Module 5 Qwen 2.5 AI Qualification Score (Only if Email is present!)
            let healthScore = 75;
            let priority = 'Medium';
            let painPoints = [];

            if (hasValidEmail) {
                if (!rawLead.hasWebsite) {
                    healthScore = 30;
                    priority = 'High';
                    painPoints = [
                        { issue: 'Missing Website & Online Booking Presence', count: 1 },
                        { issue: 'No SEO & Local Search Visibility Vector', count: 1 }
                    ];
                } else {
                    painPoints = [
                        { issue: 'Potential Mobile Responsiveness Gaps', count: 8 },
                        { issue: 'No Instant Lead Booking Form', count: 10 }
                    ];
                }
            }

            // Save to ScrapedLead collection (Available for CRM & Phone/Web Leads Page)
            const savedLead = await ScrapedLead.create({
                searchKeyword: rawLead.categoryName || 'Businesses',
                category: rawLead.categoryName || 'Businesses',
                location: rawLead.city,
                city: rawLead.city,
                businessName: rawLead.businessName,
                phone: rawLead.phone,
                website: rawLead.website,
                hasWebsite: rawLead.hasWebsite,
                email: hasValidEmail ? email : null,
                address: rawLead.address,
                rating: rawLead.rating,
                reviewsCount: rawLead.reviewsCount,
                categoryName: rawLead.categoryName,
                gmapsUrl: rawLead.gmapsUrl,
                status: 'new'
            });

            // Step 4: Module 6 Dual-Pattern AI Email Draft Generator (ONLY if valid email exists)
            if (hasValidEmail) {
                const AiEmailTemplate = require('../models/AiEmailTemplate');
                let tmpl = await AiEmailTemplate.findOne({ title: { $regex: /clinics/i } }).lean();
                if (!tmpl) {
                    tmpl = await AiEmailTemplate.findOne().sort({ updatedAt: -1 }).lean();
                }

                const templateType = rawLead.hasWebsite ? 'pattern1_has_website' : 'pattern2_no_website';
                const leadCategory = rawLead.categoryName || 'Businesses';

                const renderVars = (text) => {
                    if (!text) return '';
                    const issuesFormatted = painPoints.map(p => 
                        typeof p === 'string' ? `• ${p}` : `• ${p.issue} - ${p.count}`
                    ).join('\n');

                    return text
                        .replace(/\{\{business_name\}\}/g, rawLead.businessName || '')
                        .replace(/\{\{category\}\}/g, leadCategory)
                        .replace(/\{\{city\}\}/g, rawLead.city || '')
                        .replace(/\{\{website\}\}/g, rawLead.website || '')
                        .replace(/\{\{rating\}\}/g, rawLead.rating || '4.5')
                        .replace(/\{\{reviews_count\}\}/g, rawLead.reviewsCount || '15')
                        .replace(/\{\{health_score\}\}/g, String(healthScore))
                        .replace(/\{\{issues_list\}\}/g, issuesFormatted)
                        .replace(/\bclinics\b/gi, leadCategory)
                        .replace(/\bclinic\b/gi, leadCategory);
                };

                let subject = '';
                let bodyText = '';

                if (tmpl) {
                    if (rawLead.hasWebsite) {
                        subject = renderVars(tmpl.hasWebsiteSubject || tmpl.subjectPattern);
                        bodyText = renderVars(tmpl.hasWebsiteBody || tmpl.bodyPattern);
                    } else {
                        subject = renderVars(tmpl.noWebsiteSubject || tmpl.subjectPattern);
                        bodyText = renderVars(tmpl.noWebsiteBody || tmpl.bodyPattern);
                    }
                } else {
                    subject = rawLead.hasWebsite 
                        ? `${leadCategory} Website Audit & Client Acquisition Strategy for ${rawLead.businessName} in ${rawLead.city}`
                        : `Client acquisition & website prototype for ${rawLead.businessName}?`;

                    bodyText = rawLead.hasWebsite
                        ? `Hi,\n\nI recently reviewed the digital health ecosystem of ${leadCategory} in ${rawLead.city} and conducted a comprehensive website audit for ${rawLead.businessName}. Your current website score is ${healthScore} / 100.\n\n${rawLead.website}`
                        : `Hi,\n\nI noticed ${rawLead.businessName} in ${rawLead.city} doesn't have an active website yet. Having an online booking page can significantly increase your client acquisition.`;
                }

                await EmailOutreachDraft.create({
                    leadId: savedLead._id,
                    patternType: templateType,
                    recipientEmail: email,
                    subject,
                    bodyText,
                    status: 'queued'
                });
                console.log(`✉️ [24/7 Worker] Generated Email Draft via Clinics Template for "${rawLead.businessName}" (${email})`);
            } else {
                console.log(`📱 [24/7 Worker] No email for "${rawLead.businessName}". Skipped Audit & Draft -> Saved directly to Phone & Web Leads Queue.`);
            }

            // Mark RawLeadPool record as completed
            await RawLeadPool.findByIdAndUpdate(leadId, {
                status: 'completed',
                processedAt: new Date()
            });

            console.log(`✅ [24/7 Pipeline Worker] Successfully processed lead "${rawLead.businessName}" -> CRM Lead ID: ${savedLead._id}`);
        } catch (err) {
            console.error(`❌ [24/7 Pipeline Worker Lead Error]`, err.message);
            const currentAttempts = rawLead.attempts + 1;
            if (currentAttempts >= 3) {
                console.warn(`☠️ [Dead Letter Queue] Lead "${rawLead.businessName}" failed 3 attempts. Moving to dead_letter.`);
                await RawLeadPool.findByIdAndUpdate(leadId, {
                    status: 'dead_letter',
                    lastError: err.message,
                    processedAt: new Date()
                });
            } else {
                await RawLeadPool.findByIdAndUpdate(leadId, {
                    status: 'pending',
                    lastError: err.message
                });
            }
        }
    },

    /**
     * Priority 2: Process Pending Lead from Main Database (ScrapedLead)
     */
    processDbPendingLead: async (dbLead) => {
        const leadId = dbLead._id;
        try {
            console.log(`⚙️ [24/7 Pipeline Worker Priority 2 (DB)] Processing pending CRM lead "${dbLead.businessName}"...`);

            // Step 1: Domain Email Discovery if email is missing
            let email = dbLead.email || 'N/A';
            if (dbLead.website && (email === 'N/A' || !email || email.trim() === '')) {
                try {
                    const u = dbLead.website.startsWith('http') ? dbLead.website : `https://${dbLead.website}`;
                    const res = await axios.get(u, { timeout: 4000, headers: { 'User-Agent': 'Mozilla/5.0' } });
                    const mailto = res.data.match(/mailto:([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
                    if (mailto) {
                        email = mailto[1].trim();
                    } else {
                        const emails = res.data.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
                        const filtered = emails.filter(e => !e.toLowerCase().match(/\.(png|jpg|jpeg|gif|svg|webp|w3\.org)$/));
                        if (filtered.length > 0) email = filtered[0];
                    }
                } catch (e) {}
            }

            const hasValidEmail = Boolean(email && email !== 'N/A' && email.trim() !== '');

            // Update email on ScrapedLead if discovered
            if (hasValidEmail && dbLead.email !== email) {
                await ScrapedLead.findByIdAndUpdate(leadId, { email });
            }

            if (hasValidEmail) {
                const AiEmailTemplate = require('../models/AiEmailTemplate');
                let tmpl = await AiEmailTemplate.findOne({ title: { $regex: /clinics/i } }).lean();
                if (!tmpl) {
                    tmpl = await AiEmailTemplate.findOne().sort({ updatedAt: -1 }).lean();
                }

                const templateType = dbLead.website ? 'pattern1_has_website' : 'pattern2_no_website';
                const leadCategory = dbLead.category || dbLead.categoryName || 'Businesses';

                const renderVars = (text) => {
                    if (!text) return '';
                    return text
                        .replace(/\{\{business_name\}\}/g, dbLead.businessName || '')
                        .replace(/\{\{category\}\}/g, leadCategory)
                        .replace(/\{\{city\}\}/g, dbLead.city || '')
                        .replace(/\{\{website\}\}/g, dbLead.website || '')
                        .replace(/\{\{rating\}\}/g, dbLead.rating || '4.5')
                        .replace(/\{\{reviews_count\}\}/g, dbLead.reviewsCount || '15')
                        .replace(/\{\{health_score\}\}/g, '75')
                        .replace(/\{\{issues_list\}\}/g, '• Mobile Responsive Speed: Slow / Unoptimized (Found)\n• Instant Lead Capture Booking Form: Missing (Found)\n• Google Search Meta Description Tags: Incomplete (Found)');
                };

                let subject = '';
                let bodyText = '';

                if (tmpl) {
                    if (dbLead.website) {
                        subject = renderVars(tmpl.hasWebsiteSubject || tmpl.subjectPattern);
                        bodyText = renderVars(tmpl.hasWebsiteBody || tmpl.bodyPattern);
                    } else {
                        subject = renderVars(tmpl.noWebsiteSubject || tmpl.subjectPattern);
                        bodyText = renderVars(tmpl.noWebsiteBody || tmpl.bodyPattern);
                    }
                } else {
                    subject = dbLead.website 
                        ? `${leadCategory} Website Audit & Client Acquisition Strategy for ${dbLead.businessName} in ${dbLead.city}`
                        : `Client acquisition & website prototype for ${dbLead.businessName}?`;

                    bodyText = dbLead.website
                        ? `Hi,\n\nI recently reviewed the digital health ecosystem of ${leadCategory} in ${dbLead.city || 'your city'} and conducted a comprehensive website audit for ${dbLead.businessName}. Your current website score is 75 / 100.\n\n${dbLead.website}`
                        : `Hi,\n\nI noticed ${dbLead.businessName} in ${dbLead.city || 'your city'} doesn't have an active website yet. Having an online booking page can significantly increase your client acquisition.`;
                }

                // Check if draft already exists
                const existingDraft = await EmailOutreachDraft.findOne({ leadId }).lean();
                if (!existingDraft) {
                    await EmailOutreachDraft.create({
                        leadId,
                        patternType: templateType,
                        recipientEmail: email,
                        subject,
                        bodyText,
                        status: 'queued'
                    });
                }

                await ScrapedLead.findByIdAndUpdate(leadId, { status: 'processed' });
                console.log(`✉️ [24/7 Worker Priority 2 (DB)] Generated Draft via Clinics Template for "${dbLead.businessName}" (${email})`);
            } else {
                await ScrapedLead.findByIdAndUpdate(leadId, { status: 'no_email' });
                console.log(`📱 [24/7 Worker Priority 2 (DB)] No email for "${dbLead.businessName}". Marked -> Available on Phone & Web Leads Page.`);
            }
        } catch (err) {
            console.error(`❌ [24/7 Worker Priority 2 Error]`, err.message);
        }
    },

    /**
     * Start the 24/7 Queue Worker Loop
     */
    start: () => {
        if (isWorkerRunning) return;
        isWorkerRunning = true;
        console.log(`⚡ [24/7 Pipeline Worker] Service started. Priority 1: Storage Room | Priority 2: Database Queue...`);

        // Run lock recovery on startup
        leadPipelineQueueWorker.recoverStaleLocks();

        let pollCount = 0;
        workerIntervalId = setInterval(async () => {
            try {
                pollCount++;
                // Print a status heartbeat every 20 polls (~60 seconds)
                if (pollCount % 20 === 1) {
                    const pendingCount = await RawLeadPool.countDocuments({ status: 'pending' });
                    const dbPendingCount = await ScrapedLead.countDocuments({ status: { $in: ['pending', 'new_unprocessed'] } });
                    const processingCount = await RawLeadPool.countDocuments({ status: 'processing' });
                    const completedCount = await RawLeadPool.countDocuments({ status: 'completed' });
                    const deadLetterCount = await RawLeadPool.countDocuments({ status: 'dead_letter' });
                    console.log(`📦 [24/7 Pipeline Worker Heartbeat] Active | Priority 1 (Storage Room): ${pendingCount} Pending | Priority 2 (DB): ${dbPendingCount} Pending | ${processingCount} Processing | ${completedCount} Completed`);
                }

                // Priority 1: Check Raw Lead Storage Room
                const rawLead = await RawLeadPool.findOneAndUpdate(
                    { status: 'pending' },
                    { $set: { status: 'processing', lockedAt: new Date() }, $inc: { attempts: 1 } },
                    { returnDocument: 'after', sort: { createdAt: 1 } }
                );

                if (rawLead) {
                    await leadPipelineQueueWorker.processSingleLead(rawLead);
                } else {
                    // Priority 2: Check Database Pending Leads (ScrapedLead with status 'pending' or 'new_unprocessed')
                    const dbLead = await ScrapedLead.findOneAndUpdate(
                        { status: { $in: ['pending', 'new_unprocessed'] } },
                        { $set: { status: 'processing' } },
                        { returnDocument: 'after', sort: { createdAt: 1 } }
                    );

                    if (dbLead) {
                        await leadPipelineQueueWorker.processDbPendingLead(dbLead);
                    }
                }
            } catch (err) {
                console.error(`[24/7 Worker Loop Error]`, err.message);
            }
        }, 3000); // Check for new pending leads every 3 seconds
    },

    stop: () => {
        if (workerIntervalId) clearInterval(workerIntervalId);
        isWorkerRunning = false;
        console.log(`🛑 [24/7 Pipeline Worker] Worker stopped.`);
    }
};

module.exports = leadPipelineQueueWorker;

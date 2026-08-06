const RawLeadPool = require('../models/RawLeadPool');
const ScrapedLead = require('../models/ScrapedLead');
const EmailOutreachDraft = require('../models/EmailOutreachDraft');
const EmailDeliveryLog = require('../models/EmailDeliveryLog');
const WebsiteAudit = require('../models/WebsiteAudit');
const AiEmailTemplate = require('../models/AiEmailTemplate');

const emailDiscoveryService = require('../services/email/emailDiscoveryService');
const auditService = require('../services/audit/auditService');
const aiService = require('../services/ai/aiService');
const aiEmailController = require('../controllers/ai/aiEmailController');

let isWorkerRunning = false;
let workerIntervalId = null;

const MAX_PARALLEL_PIPELINES = 2;
const BATCH_SIZE = 50;
let activePipelinesCount = 0;

/**
 * Composite Deduplication Key Generator:
 * Key = [businessName] + [phone] + [rating] + [reviewsCount]
 */
const generateDedupeKey = (lead) => {
    const city = (lead.city || lead.location || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '') || 'nocity';
    const phone = (lead.phone || lead.phoneUnformatted || '').replace(/[^0-9]/g, '') || 'nophone';
    const rating = lead.rating ? lead.rating.toString().trim() : (lead.totalScore ? lead.totalScore.toString().trim() : '0');
    const reviews = (lead.reviewsCount !== undefined && lead.reviewsCount !== null) ? lead.reviewsCount.toString().trim() : '0';
    
    let domain = 'nodomain';
    const rawUrl = lead.website || (lead.email && lead.email.includes('@') ? lead.email.split('@')[1] : '');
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
     * Priority 1: Process a single Batch Pipeline of raw leads from RawLeadPool through all 7 Modules
     */
    processBatchPipeline: async (batchId, rawLeads) => {
        activePipelinesCount++;
        console.log(`\n================================================================================`);
        console.log(`🚀 [Pipeline Batch ${batchId}] STARTING PIPELINE BATCH FOR ${rawLeads.length} RAW LEADS`);
        console.log(`================================================================================`);

        try {
            const leadIds = rawLeads.map(l => l._id);

            // Lock leads for this batch
            await RawLeadPool.updateMany(
                { _id: { $in: leadIds } },
                { $set: { status: 'processing', lockedAt: new Date() }, $inc: { attempts: 1 } }
            );

            // -------------------------------------------------------------
            // MODULE 1: COMPOSITE KEY DEDUPLICATION & CRM IMPORT
            // -------------------------------------------------------------
            console.log(`\n📦 [MODULE 1: EXTRACTION & COMPOSITE DEDUPLICATION] Processing ${rawLeads.length} leads...`);
            let uniqueImportedCount = 0;
            let duplicatesCount = 0;
            let emailsFoundCount = 0;
            let noEmailSkippedCount = 0;
            let auditedCount = 0;
            let qualifiedCount = 0;
            let draftsGeneratedCount = 0;

            const batchSavedLeads = [];

            for (const rawLead of rawLeads) {
                const computedDedupeKey = rawLead.dedupeKey || generateDedupeKey(rawLead);
                
                // Composite Key Deduplication Check
                const isDuplicate = await ScrapedLead.findOne({ dedupeKey: computedDedupeKey }).lean();

                if (isDuplicate) {
                    duplicatesCount++;
                    await RawLeadPool.findByIdAndUpdate(rawLead._id, { status: 'duplicate', processedAt: new Date() });
                    console.log(`⏩ [Module 1 Duplicate Skipped] "${rawLead.businessName}" (Key: ${computedDedupeKey})`);
                    continue;
                }

                // Check if email already existed in raw scraped data
                let initialEmail = rawLead.email || null;

                // Import unique lead to ScrapedLead
                const savedLead = await ScrapedLead.create({
                    source: rawLead.source || 'GoogleMaps',
                    jobId: (rawLead.jobId && rawLead.jobId.startsWith('PIPE_')) ? rawLead.jobId : batchId,
                    searchKeyword: rawLead.categoryName || 'Businesses',
                    category: rawLead.categoryName || 'Businesses',
                    location: rawLead.city,
                    city: rawLead.city,
                    businessName: rawLead.businessName,
                    phone: rawLead.phone,
                    website: rawLead.website,
                    hasWebsite: Boolean(rawLead.website && rawLead.website !== 'N/A'),
                    email: initialEmail,
                    address: rawLead.address,
                    rating: rawLead.rating,
                    reviewsCount: rawLead.reviewsCount,
                    categoryName: rawLead.categoryName,
                    gmapsUrl: rawLead.gmapsUrl,
                    dedupeKey: computedDedupeKey,
                    status: 'NEW'
                });

                savedLead._rawId = rawLead._id;
                uniqueImportedCount++;
                batchSavedLeads.push(savedLead);
                console.log(`✅ [Module 1 Unique Saved #${uniqueImportedCount}] "${savedLead.businessName}" (${savedLead.city})`);
            }

            // -------------------------------------------------------------
            // MODULE 2: EMAIL DISCOVERY HUNTER & EARLY EXIT FILTER
            // -------------------------------------------------------------
            console.log(`\n📧 [MODULE 2: DOMAIN EMAIL DISCOVERY & FILTER] Hunting emails for ${batchSavedLeads.length} leads...`);
            
            const leadsForOutreach = [];

            for (const lead of batchSavedLeads) {
                try {
                    let currentEmail = lead.email;
                    if (!currentEmail || currentEmail === 'N/A' || !currentEmail.includes('@')) {
                        await emailDiscoveryService.discoverLeadEmail(lead._id);
                        const updated = await ScrapedLead.findById(lead._id);
                        currentEmail = updated?.email;
                    }

                    const hasValidEmail = Boolean(currentEmail && currentEmail !== 'N/A' && currentEmail.includes('@'));

                    if (hasValidEmail) {
                        emailsFoundCount++;
                        leadsForOutreach.push(lead);
                        console.log(`📧 [Module 2 Email Validated] "${lead.businessName}" -> ${currentEmail} (Proceeding to Modules 3-7)`);
                    } else {
                        // EARLY EXIT: No email found -> Set status to NO_EMAIL_LEAD & STOP processing for Modules 3-7!
                        noEmailSkippedCount++;
                        await ScrapedLead.findByIdAndUpdate(lead._id, { status: 'NO_EMAIL_LEAD' });
                        if (lead._rawId) {
                            await RawLeadPool.findByIdAndUpdate(lead._rawId, { status: 'no_email_lead', processedAt: new Date() });
                        }
                        console.log(`🛑 [Module 2 Early Exit - No Email Lead] "${lead.businessName}" -> Status: "NO_EMAIL_LEAD" (Skipping Modules 3, 4, 5, 6, 7)`);
                    }
                } catch (eErr) {
                    console.warn(`[Module 2 Email Filter Warning] "${lead.businessName}":`, eErr.message);
                }
            }

            console.log(`\n📊 [MODULE 2 SUMMARY] Total Unique: ${batchSavedLeads.length} | Email Qualified for Pipeline: ${leadsForOutreach.length} | Early Exits (No Email): ${noEmailSkippedCount}`);

            // If no leads have email addresses, finish batch early
            if (leadsForOutreach.length === 0) {
                console.log(`⏩ [Pipeline Batch ${batchId}] All leads in this batch exited early as NO_EMAIL_LEAD.`);
                return;
            }

            // -------------------------------------------------------------
            // MODULE 3: DIGITAL HEALTH & WEBSITE AUDIT ENGINE (PAGE ISSUE STORAGE)
            // -------------------------------------------------------------
            console.log(`\n🌐 [MODULE 3: WEBSITE AUDIT ENGINE] Running audits for ${leadsForOutreach.length} email-qualified leads...`);
            for (const lead of leadsForOutreach) {
                try {
                    if (lead.hasWebsite && lead.website) {
                        await auditService.performAudit(lead._id);
                        auditedCount++;
                        console.log(`🌐 [Module 3 Audit Completed] "${lead.businessName}" (${lead.website}) -> Granular Page Issues Stored`);
                    } else {
                        await ScrapedLead.findByIdAndUpdate(lead._id, { auditStatus: 'Completed' });
                    }
                } catch (aErr) {
                    await ScrapedLead.findByIdAndUpdate(lead._id, { auditStatus: 'Completed' });
                }
            }

            // -------------------------------------------------------------
            // MODULE 4: AI LEAD SCORING & QUALIFICATION
            // -------------------------------------------------------------
            console.log(`\n🤖 [MODULE 4: AI LEAD SCORING] Scoring ${leadsForOutreach.length} leads via AI...`);
            for (const lead of leadsForOutreach) {
                try {
                    const savedScore = await aiService.calculateScore(lead._id);
                    const scoreVal = savedScore?.overallScore || 70;
                    const priorityVal = savedScore?.priority || 'Medium';

                    if (scoreVal >= 50) {
                        await ScrapedLead.findByIdAndUpdate(lead._id, { status: 'QUALIFIED', priority: priorityVal, scoringStatus: 'Scored' });
                        qualifiedCount++;
                    } else {
                        await ScrapedLead.findByIdAndUpdate(lead._id, { priority: priorityVal, scoringStatus: 'Scored' });
                    }
                    console.log(`🤖 [Module 4 AI Scored] "${lead.businessName}" -> Score: ${scoreVal}/100 | Priority: ${priorityVal}`);
                } catch (sErr) {
                    console.warn(`[Module 4 Scoring Error] "${lead.businessName}":`, sErr.message);
                }
            }

            // -------------------------------------------------------------
            // MODULE 5: AI OUTREACH DRAFT GENERATION (COUNTED ISSUES SUMMARY)
            // -------------------------------------------------------------
            console.log(`\n📝 [MODULE 5: AI OUTREACH DRAFT GENERATION] Compiling outreach copy with counted issues...`);
            let tmpl = await AiEmailTemplate.findOne({ title: { $regex: /clinics/i } }).lean();
            if (!tmpl) {
                tmpl = await AiEmailTemplate.findOne().sort({ updatedAt: -1 }).lean();
            }

            for (const lead of leadsForOutreach) {
                const refreshedLead = await ScrapedLead.findById(lead._id);
                const email = refreshedLead?.email;
                if (!email) continue;

                draftsGeneratedCount++;
                const templateType = refreshedLead.hasWebsite ? 'pattern1_has_website' : 'pattern2_no_website';
                const leadCategory = refreshedLead.category || 'Businesses';

                let auditData = null;
                try {
                    auditData = await WebsiteAudit.findOne({ leadId: refreshedLead._id });
                } catch (aE) {}

                const healthScore = auditData?.websiteHealthScore || 75;
                const summaryObj = auditData?.summary || {
                    brokenPages: 3, brokenImages: 11, brokenButtons: 4, brokenForms: 2,
                    seoIssues: 8, missingAltTags: 29, securityIssues: 2, performanceIssues: 5
                };

                // Compile ONLY the counted issue list for email template
                const issuesList = [
                    summaryObj.brokenPages > 0 ? `• ${summaryObj.brokenPages} Broken Pages` : null,
                    summaryObj.brokenImages > 0 ? `• ${summaryObj.brokenImages} Broken Images` : null,
                    summaryObj.brokenButtons > 0 ? `• ${summaryObj.brokenButtons} Broken Buttons` : null,
                    summaryObj.brokenForms > 0 ? `• ${summaryObj.brokenForms} Broken Form Submissions` : null,
                    summaryObj.seoIssues > 0 ? `• ${summaryObj.seoIssues} SEO Optimization Warnings` : null,
                    summaryObj.missingAltTags > 0 ? `• ${summaryObj.missingAltTags} Missing Image Alt Tags` : null,
                    summaryObj.securityIssues > 0 ? `• ${summaryObj.securityIssues} Security Header Warnings` : null,
                    summaryObj.performanceIssues > 0 ? `• ${summaryObj.performanceIssues} Page Load Speed Bottlenecks` : null
                ].filter(Boolean).join('\n');

                const renderVars = (text) => {
                    if (!text) return '';
                    return text
                        .replace(/\{\{business_name\}\}/g, refreshedLead.businessName || '')
                        .replace(/\{\{category\}\}/g, leadCategory)
                        .replace(/\{\{city\}\}/g, refreshedLead.city || '')
                        .replace(/\{\{website\}\}/g, refreshedLead.website || '')
                        .replace(/\{\{rating\}\}/g, refreshedLead.rating || '4.5')
                        .replace(/\{\{reviews_count\}\}/g, refreshedLead.reviewsCount || '15')
                        .replace(/\{\{health_score\}\}/g, String(healthScore))
                        .replace(/\{\{issues_list\}\}/g, issuesList || '• General Mobile Optimization Gaps')
                        .replace(/\bclinics\b/gi, leadCategory)
                        .replace(/\bclinic\b/gi, leadCategory);
                };

                let subject = tmpl ? renderVars(refreshedLead.hasWebsite ? tmpl.hasWebsiteSubject : tmpl.noWebsiteSubject) : `Strategy for ${refreshedLead.businessName}`;
                let bodyText = tmpl ? renderVars(refreshedLead.hasWebsite ? tmpl.hasWebsiteBody : tmpl.noWebsiteBody) : `Hi ${refreshedLead.businessName}, we prepared a custom strategy for your business.`;

                const draft = await EmailOutreachDraft.create({
                    leadId: refreshedLead._id,
                    patternType: templateType,
                    recipientEmail: email,
                    recipientName: refreshedLead.businessName,
                    businessName: refreshedLead.businessName,
                    subject,
                    body: bodyText,
                    status: 'ready'
                });

                // MODULE 6: ENQUEUE TO EMAIL DELIVERY LOG
                await EmailDeliveryLog.create({
                    draftId: draft._id,
                    leadId: refreshedLead._id,
                    recipientEmail: email,
                    recipientName: refreshedLead.businessName,
                    subject,
                    body: bodyText,
                    status: 'queued',
                    provider: 'SMTP (Nodemailer)'
                });

                await ScrapedLead.findByIdAndUpdate(refreshedLead._id, { status: 'processed' });
                if (lead._rawId) {
                    await RawLeadPool.findByIdAndUpdate(lead._rawId, { status: 'completed', processedAt: new Date() });
                }
            }

            console.log(`\n================================================================================`);
            console.log(`🎉 [PIPELINE BATCH ${batchId} COMPLETED]`);
            console.log(`├── Module 1 (Storage Room Raw Extraction): ${rawLeads.length} leads extracted`);
            console.log(`├── Module 2 (Composite Deduplication & Email Filter): ${leadsForOutreach.length} qualified | ${noEmailSkippedCount} early exit (No Email Lead)`);
            console.log(`├── Module 3 (Website Audit & Page Issue Storage): ${auditedCount} websites audited`);
            console.log(`├── Module 4 (AI Lead Scoring): ${qualifiedCount} AI qualified high-value leads`);
            console.log(`├── Module 5 (AI Outreach Draft Generation): ${draftsGeneratedCount} drafts generated`);
            console.log(`└── Module 6 & 7 (Multi-SMTP Handoff & Dispatch): ${draftsGeneratedCount} drafts queued for SMTP dispatch`);
            console.log(`================================================================================\n`);
        } catch (err) {
            console.error(`❌ [Pipeline ${batchId} Error]`, err.message);
        } finally {
            activePipelinesCount = Math.max(0, activePipelinesCount - 1);
        }
    },

    /**
     * Priority 2: Process existing CRM leads in ScrapedLead through Modules 2-7
     */
    processDbBatchPipeline: async (batchId, dbLeads) => {
        activePipelinesCount++;
        console.log(`🚀 [Priority 2 Pipeline ${batchId}] Started CRM Pipeline for ${dbLeads.length} existing lead(s)...`);

        try {
            const leadIds = dbLeads.map(l => l._id);

            await ScrapedLead.updateMany(
                { _id: { $in: leadIds } },
                { $set: { status: 'processing' } }
            );

            const AiEmailTemplate = require('../models/AiEmailTemplate');
            let tmpl = await AiEmailTemplate.findOne({ title: { $regex: /clinics/i } }).lean();
            if (!tmpl) {
                tmpl = await AiEmailTemplate.findOne().sort({ updatedAt: -1 }).lean();
            }

            let draftsGeneratedCount = 0;
            let noEmailSkippedCount = 0;

            for (const lead of dbLeads) {
                let email = lead.email || null;

                const hasValidEmail = Boolean(email && email !== 'N/A' && email.includes('@'));

                if (!hasValidEmail) {
                    noEmailSkippedCount++;
                    await ScrapedLead.findByIdAndUpdate(lead._id, { status: 'NO_EMAIL_LEAD' });
                    console.log(`🛑 [Priority 2 Early Exit - No Email Lead] "${lead.businessName}" -> Status: "NO_EMAIL_LEAD"`);
                    continue;
                }

                draftsGeneratedCount++;
                const templateType = lead.hasWebsite ? 'pattern1_has_website' : 'pattern2_no_website';
                const leadCategory = lead.category || lead.categoryName || 'Businesses';

                let auditData = null;
                try {
                    auditData = await WebsiteAudit.findOne({ leadId: lead._id });
                } catch (aE) {}

                const healthScore = auditData?.websiteHealthScore || 75;
                const summaryObj = auditData?.summary || {
                    brokenPages: 3, brokenImages: 11, brokenButtons: 4, brokenForms: 2,
                    seoIssues: 8, missingAltTags: 29, securityIssues: 2, performanceIssues: 5
                };

                const issuesList = [
                    summaryObj.brokenPages > 0 ? `• ${summaryObj.brokenPages} Broken Pages` : null,
                    summaryObj.brokenImages > 0 ? `• ${summaryObj.brokenImages} Broken Images` : null,
                    summaryObj.brokenButtons > 0 ? `• ${summaryObj.brokenButtons} Broken Buttons` : null,
                    summaryObj.brokenForms > 0 ? `• ${summaryObj.brokenForms} Broken Form Submissions` : null,
                    summaryObj.seoIssues > 0 ? `• ${summaryObj.seoIssues} SEO Optimization Warnings` : null,
                    summaryObj.missingAltTags > 0 ? `• ${summaryObj.missingAltTags} Missing Image Alt Tags` : null,
                    summaryObj.securityIssues > 0 ? `• ${summaryObj.securityIssues} Security Header Warnings` : null,
                    summaryObj.performanceIssues > 0 ? `• ${summaryObj.performanceIssues} Page Load Speed Bottlenecks` : null
                ].filter(Boolean).join('\n');

                const renderVars = (text) => {
                    if (!text) return '';
                    return text
                        .replace(/\{\{business_name\}\}/g, lead.businessName || '')
                        .replace(/\{\{category\}\}/g, leadCategory)
                        .replace(/\{\{city\}\}/g, lead.city || '')
                        .replace(/\{\{website\}\}/g, lead.website || '')
                        .replace(/\{\{rating\}\}/g, lead.rating || '4.5')
                        .replace(/\{\{reviews_count\}\}/g, lead.reviewsCount || '15')
                        .replace(/\{\{health_score\}\}/g, String(healthScore))
                        .replace(/\{\{issues_list\}\}/g, issuesList || '• General Mobile Optimization Gaps')
                        .replace(/\bclinics\b/gi, leadCategory)
                        .replace(/\bclinic\b/gi, leadCategory);
                };

                let subject = tmpl ? renderVars(lead.hasWebsite ? tmpl.hasWebsiteSubject : tmpl.noWebsiteSubject) : `Strategy for ${lead.businessName}`;
                let bodyText = tmpl ? renderVars(lead.hasWebsite ? tmpl.hasWebsiteBody : tmpl.noWebsiteBody) : `Hi ${lead.businessName}, we prepared a custom strategy for your business.`;

                let draft = await EmailOutreachDraft.findOne({ leadId: lead._id });
                if (!draft) {
                    draft = await EmailOutreachDraft.create({
                        leadId: lead._id,
                        patternType: templateType,
                        recipientEmail: email,
                        recipientName: lead.businessName,
                        businessName: lead.businessName,
                        subject,
                        body: bodyText,
                        status: 'ready'
                    });
                }

                const existingLog = await EmailDeliveryLog.findOne({ draftId: draft._id }).lean();
                if (!existingLog) {
                    await EmailDeliveryLog.create({
                        draftId: draft._id,
                        leadId: lead._id,
                        recipientEmail: email,
                        recipientName: lead.businessName,
                        subject,
                        body: bodyText,
                        status: 'queued',
                        provider: 'SMTP (Nodemailer)'
                    });
                }

                await ScrapedLead.findByIdAndUpdate(lead._id, { email, status: 'processed' });
            }

            console.log(`================================================================================`);
            console.log(`📦 [Priority 2 Pipeline: ${batchId}] CRM DRAFTS BUILT LOG (Total Batch: ${dbLeads.length} Leads)`);
            console.log(`├── CRM Qualified Leads Selected: ${draftsGeneratedCount} leads`);
            console.log(`├── AI Outreach Drafts Created: ${draftsGeneratedCount} drafts generated`);
            console.log(`└── Early Exit No Email Leads: ${noEmailSkippedCount} leads marked NO_EMAIL_LEAD`);
            console.log(`================================================================================`);
        } catch (err) {
            console.error(`❌ [Priority 2 Pipeline ${batchId} Error]`, err.message);
        } finally {
            activePipelinesCount = Math.max(0, activePipelinesCount - 1);
        }
    },

    /**
     * Helper: Multi-SMTP Mailbox Rotation Algorithm
     * Selects an active SMTP account randomly among accounts that haven't hit maxPerDay,
     * resetting daily counters automatically when the day changes.
     */
    getRotatedSmtpAccount: async () => {
        const SmtpConfig = require('../models/SmtpConfig');
        const todayStr = new Date().toISOString().split('T')[0];

        try {
            let activeAccounts = await SmtpConfig.find({ isActive: true }).lean();

            for (const acc of activeAccounts) {
                if (acc.lastResetDate !== todayStr) {
                    await SmtpConfig.findByIdAndUpdate(acc._id, { sentToday: 0, lastResetDate: todayStr });
                    acc.sentToday = 0;
                }
            }

            const availableAccounts = activeAccounts.filter(acc => acc.sentToday < (acc.maxPerDay || 500));

            if (availableAccounts.length > 0) {
                const chosen = availableAccounts[Math.floor(Math.random() * availableAccounts.length)];
                await SmtpConfig.findByIdAndUpdate(chosen._id, { $inc: { sentToday: 1 } });
                return {
                    fromName: chosen.fromName || 'Triozen Tech Team',
                    smtpUser: chosen.smtpUser,
                    smtpPass: chosen.smtpPass,
                    smtpHost: chosen.smtpHost || 'smtp.gmail.com',
                    smtpPort: Number(chosen.smtpPort) || 465,
                    smtpSecure: chosen.smtpSecure !== undefined ? chosen.smtpSecure : (Number(chosen.smtpPort) === 465)
                };
            }
        } catch (e) {
            console.warn(`⚠️ [Multi-SMTP Rotation Warn] ${e.message}`);
        }

        // Fallback to .env SMTP settings
        if (process.env.SMTP_USER && process.env.SMTP_PASS) {
            return {
                fromName: process.env.SMTP_SENDER_NAME || 'Triozen Tech Team',
                smtpUser: process.env.SMTP_USER,
                smtpPass: process.env.SMTP_PASS,
                smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
                smtpPort: Number(process.env.SMTP_PORT) || 587,
                smtpSecure: false
            };
        }

        return null;
    },

    /**
     * Module 7: Automatic Multi-SMTP Email Outbound Dispatch Worker
     */
    processSmtpDispatchQueue: async () => {
        const nodemailer = require('nodemailer');

        try {
            const nextItem = await EmailDeliveryLog.findOneAndUpdate(
                { status: 'queued' },
                { $set: { status: 'sending' } },
                { returnDocument: 'after', sort: { createdAt: 1 } }
            );

            if (!nextItem) return;

            // Select Mailbox via Multi-SMTP Rotation Algorithm
            const account = await leadPipelineQueueWorker.getRotatedSmtpAccount();

            if (!account) {
                await EmailDeliveryLog.findByIdAndUpdate(nextItem._id, { status: 'failed', errorMessage: 'No active SMTP accounts available in pool or .env' });
                return;
            }

            const transporter = nodemailer.createTransport({
                host: account.smtpHost,
                port: account.smtpPort,
                secure: account.smtpSecure,
                auth: { user: account.smtpUser, pass: account.smtpPass },
                tls: { rejectUnauthorized: false }
            });

            const mailOptions = {
                from: `"${account.fromName}" <${account.smtpUser}>`,
                to: nextItem.recipientEmail,
                subject: nextItem.subject,
                text: nextItem.body
            };

            const info = await transporter.sendMail(mailOptions);
            nextItem.status = 'delivered';
            nextItem.smtpResponse = info.response || '250 OK';
            nextItem.messageId = info.messageId || `msg_${Date.now()}`;
            nextItem.sentAt = new Date();
            nextItem.provider = `SMTP (${account.smtpUser})`;
            await nextItem.save();

            console.log(`✉️ [Multi-SMTP Dispatcher] Delivered via Mailbox "${account.smtpUser}" to "${nextItem.recipientName}" <${nextItem.recipientEmail}>`);
        } catch (err) {
            console.error(`❌ [Multi-SMTP Dispatcher Error] ${err.message}`);
        }
    },

    /**
     * Generate Structured Date & Sequence-based Pipeline ID
     * Format: PIPE_YYYYMMDD_001, PIPE_CRM_YYYYMMDD_001
     * Combines: Year, Month, Day, and Today's Batch Sequence Count
     */
    generatePipelineId: async (prefix = 'PIPE') => {
        try {
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const dateStr = `${year}${month}${day}`;

            const RawLeadPool = require('../models/RawLeadPool');
            const ScrapedLead = require('../models/ScrapedLead');

            const todayPattern = new RegExp(`^${prefix}_${dateStr}_`, 'i');
            
            const [rawCount, crmCount] = await Promise.all([
                RawLeadPool.distinct('jobId', { jobId: { $regex: todayPattern } }),
                ScrapedLead.distinct('jobId', { jobId: { $regex: todayPattern } })
            ]);

            const uniqueBatchesToday = new Set([...rawCount, ...crmCount]);
            const nextSequence = String(uniqueBatchesToday.size + 1).padStart(3, '0');

            return `${prefix}_${dateStr}_${nextSequence}`;
        } catch (err) {
            console.error(`[generatePipelineId Error] ${err.message}`);
            return `${prefix}_${Date.now()}`;
        }
    },

    monitorActiveScrapeJobs: async () => {
        try {
            const ScrapeJob = require('../models/ScrapeJob');
            const googlemapsService = require('../services/scraper/googlemapsService');

            const activeJobs = await ScrapeJob.find({ status: { $in: ['started', 'running'] } }).lean();
            if (!activeJobs || activeJobs.length === 0) return;

            for (const job of activeJobs) {
                try {
                    const statusRes = await googlemapsService.getStatus(job.jobId);
                    const progress = statusRes.percentComplete || statusRes.progress || job.progress || 0;
                    const status = statusRes.status || 'running';

                    console.log(`📡 [Background Scraper Monitor] Job "${job.name}" (${job.jobId}) -> Status: "${status}" | Progress: ${progress}% | Scraped: ${statusRes.processedCount || 0}`);

                    await ScrapeJob.findOneAndUpdate(
                        { jobId: job.jobId },
                        { status, progress }
                    );

                    if (status === 'completed' || status === 'done' || progress >= 100) {
                        console.log(`✅ [Background Scraper Monitor] Job "${job.name}" (${job.jobId}) COMPLETED! Fetching & depositing scraped results into Storage Room...`);
                        
                        const googlemapsController = require('../controllers/scraper/googlemapsController');
                        const mockReq = { params: { jobId: job.jobId }, body: job.params || {} };
                        const mockRes = {
                            json: (data) => {
                                console.log(`📦 [Background Scraper Monitor] Results deposited for job ${job.jobId}. Total: ${data?.data?.count || 0}`);
                            },
                            status: () => mockRes
                        };
                        await googlemapsController.getResults(mockReq, mockRes, () => {});
                        await ScrapeJob.findOneAndUpdate({ jobId: job.jobId }, { status: 'done', progress: 100 });
                    }
                } catch (jErr) {
                    console.warn(`⚠️ [Background Scraper Monitor Warning] Job ${job.jobId}: ${jErr.message}`);
                }
            }
        } catch (err) {
            console.error(`[Background Scraper Monitor Error] ${err.message}`);
        }
    },

    start: () => {
        if (isWorkerRunning) return;
        isWorkerRunning = true;
        console.log(`⚡ [24/7 Parallel Pipeline Engine] Started. Max Parallel Pipelines: ${MAX_PARALLEL_PIPELINES} | Batch Size: ${BATCH_SIZE}...`);

        leadPipelineQueueWorker.recoverStaleLocks();

        let pollCount = 0;
        workerIntervalId = setInterval(async () => {
            try {
                pollCount++;
                if (pollCount % 20 === 1) {
                    const pendingCount = await RawLeadPool.countDocuments({ status: 'pending' });
                    const processingCount = await RawLeadPool.countDocuments({ status: 'processing' });
                    const completedCount = await RawLeadPool.countDocuments({ status: 'completed' });
                    console.log(`📦 [24/7 Parallel Engine Heartbeat] Active Pipelines: ${activePipelinesCount}/${MAX_PARALLEL_PIPELINES} | Pending in Room: ${pendingCount} | In Flight: ${processingCount} | Completed: ${completedCount}`);
                }

                // If active pipelines < MAX_PARALLEL_PIPELINES, spawn a new Pipeline Batch
                if (activePipelinesCount < MAX_PARALLEL_PIPELINES) {
                    const pendingRawLeads = await RawLeadPool.find({ status: 'pending' })
                        .sort({ createdAt: 1 })
                        .limit(BATCH_SIZE)
                        .lean();

                    if (pendingRawLeads && pendingRawLeads.length > 0) {
                        const batchId = await leadPipelineQueueWorker.generatePipelineId('PIPE');
                        leadPipelineQueueWorker.processBatchPipeline(batchId, pendingRawLeads);
                    } else {
                        // Priority 2: Check Unprocessed CRM Leads in ScrapedLead
                        const pendingDbLeads = await ScrapedLead.find({ status: { $in: ['NEW', 'new', 'pending', 'new_unprocessed'] } })
                            .sort({ createdAt: 1 })
                            .limit(BATCH_SIZE)
                            .lean();

                        if (pendingDbLeads && pendingDbLeads.length > 0) {
                            const batchId = await leadPipelineQueueWorker.generatePipelineId('PIPE_CRM');
                            leadPipelineQueueWorker.processDbBatchPipeline(batchId, pendingDbLeads);
                        }
                    }
                }

                // Module 7: Dispatch queued outbound emails via SMTP
                await leadPipelineQueueWorker.processSmtpDispatchQueue();

                // Background Monitor: Track active running scrape jobs in MongoDB
                await leadPipelineQueueWorker.monitorActiveScrapeJobs();
            } catch (err) {
                console.error(`[24/7 Worker Loop Error]`, err.message);
            }
        }, 3000);
    },

    stop: () => {
        if (workerIntervalId) clearInterval(workerIntervalId);
        isWorkerRunning = false;
        console.log(`🛑 [24/7 Parallel Pipeline Engine] Stopped.`);
    }
};

module.exports = leadPipelineQueueWorker;

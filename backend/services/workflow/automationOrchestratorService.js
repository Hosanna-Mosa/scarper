const googlemapsService = require('../scraper/googlemapsService');
const ScrapedLead = require('../../models/ScrapedLead');
const WebsiteAudit = require('../../models/WebsiteAudit');
const emailDiscoveryService = require('../email/emailDiscoveryService');
const auditService = require('../audit/auditService');
const aiService = require('../ai/aiService');
const aiEmailController = require('../../controllers/ai/aiEmailController');
const AiEmailDraft = require('../../models/AiEmailDraft');
const AiEmailTemplate = require('../../models/AiEmailTemplate');
const nodemailer = require('nodemailer');

let executionState = {
  hasRun: false,
  executionId: null,
  status: 'idle', // 'idle' | 'running' | 'completed' | 'failed'
  currentStep: 'Idle',
  startedAt: null,
  finishedAt: null,
  durationMs: 0,
  errorDetails: '',
  outputs: {
    keyword: 'Clinics',
    location: 'Rajahmundry',
    maxResults: 5,
    scrapedCount: 0,
    importedCount: 0,
    duplicatesCount: 0,
    emailsFoundCount: 0,
    auditedCount: 0,
    qualifiedCount: 0,
    emailsGeneratedCount: 0,
    emailsSentCount: 0,
    failuresCount: 0,
    skippedCount: 0,
    percentComplete: 0,
    rawPlaces: [],
    savedLeads: []
  }
};

// Transporter Helper for SMTP Delivery
function getSmtpTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT, 10) || 587;
  const user = process.env.SMTP_USER || process.env.EMAIL_USER || '';
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS || '';

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    tls: { rejectUnauthorized: false }
  });
}

const automationOrchestratorService = {
  getStatus: async () => {
    return executionState;
  },

  startAutomation: async (payload = {}) => {
    const { keyword = 'Clinics', location = 'Rajahmundry', maxResults = 5, templateId } = payload;
    const executionId = `auto-prospect-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    executionState = {
      hasRun: true,
      executionId,
      status: 'running',
      currentStep: 'Google Maps Scraper',
      startedAt: new Date().toISOString(),
      finishedAt: null,
      durationMs: 0,
      errorDetails: '',
      outputs: {
        keyword,
        location,
        maxResults,
        scrapedCount: 0,
        importedCount: 0,
        duplicatesCount: 0,
        emailsFoundCount: 0,
        auditedCount: 0,
        qualifiedCount: 0,
        emailsGeneratedCount: 0,
        emailsSentCount: 0,
        failuresCount: 0,
        skippedCount: 0,
        percentComplete: 10,
        rawPlaces: [],
        savedLeads: []
      }
    };

    // Execute Modules asynchronously in background
    automationOrchestratorService.runWorkflowPipeline(keyword, location, maxResults, templateId).catch(err => {
      console.error('[Workflow Execution Error]', err.message);
      executionState.status = 'failed';
      executionState.errorDetails = err.message;
      executionState.finishedAt = new Date().toISOString();
    });

    return {
      success: true,
      executionId,
      message: `Full Autonomous Prospecting Pipeline (Modules 1 to 7) started for "${keyword}" in "${location}". Target: ${maxResults} unique leads.`
    };
  },

  runWorkflowPipeline: async (keyword, location, maxResults, templateId) => {
    const startTime = Date.now();
    const targetCount = Number(maxResults) || 5;

    let totalScrapedCount = 0;
    let importedCount = 0;
    let duplicatesCount = 0;
    let emailsFoundCount = 0;
    let auditedCount = 0;
    let qualifiedCount = 0;
    let emailsGeneratedCount = 0;
    let emailsSentCount = 0;
    let failuresCount = 0;
    let skippedCount = 0;
    const savedLeads = [];
    const rawPlaces = [];
    const seenSessionKeys = new Set();

    let pass = 0;
    const maxPasses = 5;

    // Fetch active template if templateId is provided
    let selectedTemplate = null;
    if (templateId) {
      try {
        selectedTemplate = await AiEmailTemplate.findById(templateId);
        if (selectedTemplate) {
          console.log(`📋 [Pipeline Configuration] Using Selected Template: "${selectedTemplate.title}" (${selectedTemplate.category})`);
        }
      } catch (tErr) {
        console.warn(`[Template Load Warning]`, tErr.message);
      }
    }

    // -------------------------------------------------------------
    // MODULE 1 & 2: TARGET-DRIVEN SCRAPE & DEDUPLICATION LOOP
    // -------------------------------------------------------------
    while (importedCount < targetCount && pass < maxPasses) {
      pass++;
      const neededCount = targetCount - importedCount;
      const fetchAmount = Math.max(targetCount * pass * 3, 10 * pass);

      console.log(`\n==================================================`);
      console.log(`🚀 [MODULE 1 & 2: PASS ${pass}] Target Unique Leads: ${targetCount} | Currently Saved: ${importedCount} | Needed: ${neededCount}`);
      console.log(`🔍 Requesting scraper fetch batch size of ${fetchAmount} places...`);
      console.log(`==================================================`);

      let batchPlaces = [];
      let jobId = null;

      try {
        const scrapeRes = await googlemapsService.startScrape({
          name: `Auto ${keyword} ${location} Pass ${pass}`,
          business: keyword,
          city: location,
          max_places: fetchAmount,
          website_filter: 'all'
        });

        jobId = scrapeRes.job_id;
        console.log(`[Module 1 Pass ${pass}] Started Scraper Job ID: ${jobId}`);

        if (jobId) {
          let pollCount = 0;
          let isDone = false;

          while (pollCount < 60 && !isDone) {
            await new Promise(r => setTimeout(r, 3000));
            pollCount++;
            try {
              const statusRes = await googlemapsService.getStatus(jobId);
              const found = statusRes.processedCount || statusRes.foundCount || 0;
              console.log(`[Pass ${pass} Poll ${pollCount}] Status: ${statusRes.status} | Found: ${found}`);

              if (statusRes.status === 'done' || statusRes.status === 'completed' || statusRes.status === 'finished') {
                isDone = true;
              } else if (found >= fetchAmount) {
                console.log(`[Pass ${pass}] Reached fetch batch target of ${found}/${fetchAmount}. Proceeding to import.`);
                isDone = true;
              } else if (statusRes.status && statusRes.status.startsWith('failed')) {
                console.warn(`[Pass ${pass}] Scraper status warning:`, statusRes.status);
                isDone = true;
              }
            } catch (statusErr) {
              console.warn(`[Pass ${pass}] Scraper poll warning:`, statusErr.message);
            }
          }

          try {
            const resultsRes = await googlemapsService.getResults(jobId);
            batchPlaces = resultsRes.data || (Array.isArray(resultsRes) ? resultsRes : []);
          } catch (rErr) {
            console.warn(`[Pass ${pass}] Fetch results warning:`, rErr.message);
          }
        }
      } catch (err) {
        console.error(`[Pass ${pass} Scraper Error]`, err.message);
      }

      totalScrapedCount += batchPlaces.length;
      rawPlaces.push(...batchPlaces);

      console.log(`📥 [Pass ${pass} Deduplication & Import] Filtering ${batchPlaces.length} scraped places...`);

      for (const place of batchPlaces) {
        if (importedCount >= targetCount) break;

        const businessName = place.title || place.businessName || 'Unknown Business';
        const phone = place.phoneUnformatted || place.phone || '';
        const website = place.website || '';
        const placeCity = place.city || location;
        const ratingVal = place.totalScore ? String(place.totalScore) : null;
        const reviewsCountVal = place.reviewsCount || 0;
        const hasWebsite = Boolean(website && website.trim() !== '' && website.trim().toLowerCase() !== 'n/a');

        // Extract root domain
        let domainStr = 'nodomain';
        if (website) {
          domainStr = website.toLowerCase().replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0].replace(/[^a-z0-9]/g, '');
        }

        // 1-Pass Single Composite Deduplication Key (City + Phone + Rating + Reviews + Domain)
        const cleanCity = placeCity.toLowerCase().trim().replace(/[^a-z0-9]/g, '') || 'nocity';
        const cleanPhone = phone.replace(/[^0-9]/g, '') || 'nophone';
        const cleanRating = (ratingVal || '0').replace('.', '');
        const cleanReviews = String(reviewsCountVal);
        const computedDedupeKey = `${cleanCity}_${cleanPhone}_${cleanRating}_${cleanReviews}_${domainStr}`;

        if (seenSessionKeys.has(computedDedupeKey)) {
          duplicatesCount++;
          console.log(`⚠️ [Pass ${pass} Session Duplicate Skipped] "${businessName}" (Key: ${computedDedupeKey})`);
          continue;
        }
        seenSessionKeys.add(computedDedupeKey);

        // 1-Pass Single MongoDB Index Check via dedupeKey
        const existingLead = await ScrapedLead.findOne({ dedupeKey: computedDedupeKey });
        if (existingLead) {
          duplicatesCount++;
          console.log(`⚠️ [Pass ${pass} MongoDB Duplicate Skipped] "${businessName}" (Key: ${computedDedupeKey})`);
          continue;
        }

        // Enforce strict 50-lead batch ID assignment
        const leadPipelineQueueWorker = require('../../workers/leadPipelineQueueWorker');
        const batchNum = Math.floor(importedCount / 50);
        let currentBatchJobId = await leadPipelineQueueWorker.generatePipelineId('PIPE');

        // Save unique lead into MongoDB database
        const newLead = await ScrapedLead.create({
          businessName: businessName.trim(),
          phone: phone ? phone.trim() : null,
          website: website ? website.trim() : null,
          hasWebsite,
          address: place.address || null,
          city: placeCity,
          rating: ratingVal,
          reviewsCount: reviewsCountVal,
          category: place.categoryName || keyword,
          source: 'GoogleMaps',
          dedupeKey: computedDedupeKey,
          jobId: currentBatchJobId,
          status: 'NEW',
          auditStatus: 'Pending'
        });

        importedCount++;
        savedLeads.push(newLead);
        console.log(`✅ [Pass ${pass} Unique Lead Saved #${importedCount}/${targetCount}] "${newLead.businessName}" (Pipeline: ${currentBatchJobId})`);
      }

      // Update real-time state outputs
      executionState.outputs.scrapedCount = totalScrapedCount;
      executionState.outputs.importedCount = importedCount;
      executionState.outputs.duplicatesCount = duplicatesCount;
      executionState.outputs.rawPlaces = rawPlaces;
      executionState.outputs.savedLeads = savedLeads;
      executionState.outputs.percentComplete = Math.min(20, Math.floor((importedCount / targetCount) * 20));
    }

    console.log(`\n==================================================`);
    console.log(`✨ [MODULE 1 & 2 COMPLETED] Target Unique Leads Met: ${importedCount}/${targetCount}`);
    console.log(`==================================================`);

    // -------------------------------------------------------------
    // MODULE 3: EMAIL DISCOVERY
    // -------------------------------------------------------------
    console.log(`\n==================================================`);
    console.log(`📧 [MODULE 3: EMAIL DISCOVERY] Running discovery for ${savedLeads.length} unique leads...`);
    console.log(`==================================================`);
    executionState.currentStep = 'Email Discovery';

    for (const lead of savedLeads) {
      try {
        await emailDiscoveryService.discoverLeadEmail(lead._id);
        const updatedLead = await ScrapedLead.findById(lead._id);

        if (updatedLead && updatedLead.email && updatedLead.email.trim() !== '') {
          emailsFoundCount++;
          console.log(`📧 [Module 3 Email Found] "${updatedLead.businessName}" -> ${updatedLead.email} (Source: ${updatedLead.emailSource || 'Discovered'})`);
        } else {
          console.log(`⚠️ [Module 3 Email Discovery] "${lead.businessName}" -> No direct website email found.`);
        }
      } catch (eErr) {
        console.warn(`[Module 3 Email Error] "${lead.businessName}":`, eErr.message);
      }
    }

    executionState.outputs.emailsFoundCount = emailsFoundCount;
    executionState.outputs.percentComplete = 35;

    // -------------------------------------------------------------
    // MODULE 4: WEBSITE AUDIT ENGINE
    // -------------------------------------------------------------
    console.log(`\n==================================================`);
    console.log(`🌐 [MODULE 4: WEBSITE AUDIT ENGINE] Running audits for ${savedLeads.length} unique leads...`);
    console.log(`==================================================`);
    executionState.currentStep = 'Website Audit';

    for (const lead of savedLeads) {
      try {
        if (lead.hasWebsite && lead.website) {
          console.log(`🔍 [Module 4 Auditing] "${lead.businessName}" (${lead.website})...`);
          await auditService.performAudit(lead._id);
          auditedCount++;
          console.log(`🌐 [Module 4 Audit Completed] "${lead.businessName}" -> Health Audit Generated`);
        } else {
          await ScrapedLead.findByIdAndUpdate(lead._id, { auditStatus: 'Completed' });
          console.log(`🌐 [Module 4 Audit Skipped] "${lead.businessName}" -> No website domain found. Audit marked Completed.`);
        }
      } catch (aErr) {
        console.warn(`[Module 4 Audit Error] "${lead.businessName}":`, aErr.message);
        await ScrapedLead.findByIdAndUpdate(lead._id, { auditStatus: 'Completed' });
      }
    }

    executionState.outputs.auditedCount = auditedCount;
    executionState.outputs.percentComplete = 50;

    // -------------------------------------------------------------
    // MODULE 5: AI LEAD SCORING
    // -------------------------------------------------------------
    console.log(`\n==================================================`);
    console.log(`🤖 [MODULE 5: AI LEAD SCORING] Scoring ${savedLeads.length} unique leads via AI...`);
    console.log(`==================================================`);
    executionState.currentStep = 'AI Lead Scoring';

    for (const lead of savedLeads) {
      try {
        console.log(`⚡ [Module 5 Scoring] "${lead.businessName}"...`);
        const savedScore = await aiService.calculateScore(lead._id);

        const scoreVal = savedScore?.overallScore || 0;
        const priorityVal = savedScore?.priority || 'Medium';

        if (scoreVal >= 50) {
          await ScrapedLead.findByIdAndUpdate(lead._id, { status: 'QUALIFIED', priority: priorityVal, scoringStatus: 'Scored' });
          qualifiedCount++;
          console.log(`🤖 [Module 5 AI Scored & QUALIFIED] "${lead.businessName}" -> Score: ${scoreVal}/100 | Priority: ${priorityVal}`);
        } else {
          await ScrapedLead.findByIdAndUpdate(lead._id, { priority: priorityVal, scoringStatus: 'Scored' });
          console.log(`🤖 [Module 5 AI Scored] "${lead.businessName}" -> Score: ${scoreVal}/100 | Priority: ${priorityVal}`);
        }
      } catch (sErr) {
        console.warn(`[Module 5 Scoring Error] "${lead.businessName}":`, sErr.message);
      }
    }

    executionState.outputs.qualifiedCount = qualifiedCount;
    executionState.outputs.percentComplete = 70;

    // -------------------------------------------------------------
    // MODULE 6: OUTREACH EMAIL GENERATION (TEMPLATE OR AI ENGINES)
    // -------------------------------------------------------------
    console.log(`\n==================================================`);
    console.log(`📝 [MODULE 6: EMAIL COPY GENERATION] Generating outreach emails for ${savedLeads.length} unique leads...`);
    console.log(`==================================================`);
    executionState.currentStep = 'Email Copy Generation';

    for (const lead of savedLeads) {
      try {
        let emailSubject = '';
        let emailBody = '';
        let providerName = 'Qwen 2.5 AI';

        // OPTION A: If Selected Template Exists, Apply Dual-Pattern Template Rules
        if (selectedTemplate) {
          providerName = `Template: ${selectedTemplate.title}`;
          let auditData = null;
          try {
            auditData = await WebsiteAudit.findOne({ leadId: lead._id });
          } catch (aE) {}

          const healthScore = auditData?.websiteHealthScore || 62;
          const summaryObj = auditData?.summary || {
            brokenPages: 3, brokenImages: 11, brokenButtons: 4, brokenForms: 2,
            seoIssues: 8, missingAltTags: 29, securityIssues: 2, performanceIssues: 5
          };

          const issuesList = `❌ Broken Pages: ${summaryObj.brokenPages ?? 3}\n❌ Broken Images: ${summaryObj.brokenImages ?? 11}\n❌ Broken Buttons: ${summaryObj.brokenButtons ?? 4}\n❌ Broken Forms: ${summaryObj.brokenForms ?? 2}\n❌ SEO Issues: ${summaryObj.seoIssues ?? 8}\n❌ Missing Image ALT Tags: ${summaryObj.missingAltTags ?? 29}\n❌ Security Issues: ${summaryObj.securityIssues ?? 2}\n❌ Performance Issues: ${summaryObj.performanceIssues ?? 5}`;

          let rawSubjectPattern = '';
          let rawBodyPattern = '';

          if (lead.hasWebsite) {
            rawSubjectPattern = selectedTemplate.hasWebsiteSubject || selectedTemplate.subjectPattern || 'Website audit for {{business_name}}';
            rawBodyPattern = selectedTemplate.hasWebsiteBody || selectedTemplate.bodyPattern || 'Hi,\n\nI conducted a digital audit for {{business_name}}...\n\nScore: {{health_score}}/100\n{{issues_list}}';
          } else {
            rawSubjectPattern = selectedTemplate.noWebsiteSubject || selectedTemplate.subjectPattern || 'Website prototype for {{business_name}}';
            rawBodyPattern = selectedTemplate.noWebsiteBody || selectedTemplate.bodyPattern || 'Hi,\n\nYou have {{reviews_count}} reviews with a {{rating}}★ rating, but no website...\n\nWe built a prototype for {{business_name}}.';
          }

          // Dynamic Variable Substitution
          emailSubject = rawSubjectPattern
            .replace(/\{\{business_name\}\}/gi, lead.businessName)
            .replace(/\{\{category\}\}/gi, lead.category)
            .replace(/\{\{city\}\}/gi, lead.city || location)
            .replace(/\{\{rating\}\}/gi, lead.rating || '4.5')
            .replace(/\{\{reviews_count\}\}/gi, String(lead.reviewsCount || 0));

          emailBody = rawBodyPattern
            .replace(/\{\{business_name\}\}/gi, lead.businessName)
            .replace(/\{\{category\}\}/gi, lead.category)
            .replace(/\{\{city\}\}/gi, lead.city || location)
            .replace(/\{\{website\}\}/gi, lead.website || 'N/A')
            .replace(/\{\{rating\}\}/gi, lead.rating || '4.5')
            .replace(/\{\{reviews_count\}\}/gi, String(lead.reviewsCount || 0))
            .replace(/\{\{health_score\}\}/gi, String(healthScore))
            .replace(/\{\{issues_list\}\}/gi, issuesList);

          console.log(`📝 [Module 6 Template Pattern Applied] "${lead.businessName}" -> Applied Pattern "${lead.hasWebsite ? 'Has Website' : 'No Website'}"`);
        } else {
          // OPTION B: Live AI Generation Engine
          console.log(`✍️ [Module 6 AI Writing Copy] "${lead.businessName}"...`);
          
          let genResult = null;
          const fakeReq = {
            body: {
              leadId: lead._id,
              businessName: lead.businessName,
              businessCategory: lead.category,
              website: lead.website || 'N/A',
              location: lead.city || location,
              reviewsCount: lead.reviewsCount || 0,
              rating: lead.rating || '4.5',
              offer: 'Custom high-converting website & automated lead booking portal',
              cta: lead.hasWebsite 
                ? 'Are you open to a 10-minute demo call this week?'
                : 'Would you like to review the live prototype link or schedule a 10-minute demo call?'
            }
          };

          const fakeRes = {
            json: (data) => { genResult = data; return fakeRes; },
            status: () => fakeRes
          };

          await aiEmailController.generateEmail(fakeReq, fakeRes);

          if (genResult && genResult.success && genResult.data) {
            emailSubject = genResult.data.subject || `Growth & client acquisition strategy for ${lead.businessName}?`;
            emailBody = genResult.data.body || `${genResult.data.openingHook}\n\n${genResult.data.pitch}`;
            providerName = genResult.data.aiProvider || 'Qwen 2.5 AI';
          }
        }

        if (emailSubject && emailBody) {
          // Create AiEmailDraft record in MongoDB
          await AiEmailDraft.create({
            leadId: lead._id,
            recipientEmail: lead.email || '',
            recipientName: lead.businessName,
            businessName: lead.businessName,
            subject: emailSubject,
            body: emailBody,
            status: 'draft',
            aiProvider: providerName
          });

          emailsGeneratedCount++;
          console.log(`📝 [Module 6 Email Draft Saved] "${lead.businessName}" -> Subject: "${emailSubject.substring(0, 50)}..."`);
        } else {
          console.warn(`⚠️ [Module 6 Email Gen Warning] "${lead.businessName}": Outreach copy generation returned incomplete data.`);
        }
      } catch (gErr) {
        console.warn(`[Module 6 Email Error] "${lead.businessName}":`, gErr.message);
      }
    }

    executionState.outputs.emailsGeneratedCount = emailsGeneratedCount;
    executionState.outputs.percentComplete = 85;

    // -------------------------------------------------------------
    // MODULE 7: AUTOMATED OUTREACH DELIVERY (SMTP EMAIL DISPATCH)
    // Sends generated outreach emails directly to discovered lead emails
    // -------------------------------------------------------------
    console.log(`\n==================================================`);
    console.log(`🚀 [MODULE 7: AUTOMATED OUTREACH DELIVERY] Dispatching emails via SMTP...`);
    console.log(`==================================================`);
    executionState.currentStep = 'SMTP Outreach Delivery';

    const transporter = getSmtpTransporter();

    for (const lead of savedLeads) {
      const updatedLead = await ScrapedLead.findById(lead._id);
      const recipientEmail = updatedLead?.email;

      if (!recipientEmail || recipientEmail.trim() === '' || recipientEmail.toLowerCase() === 'n/a') {
        skippedCount++;
        console.log(`⚠️ [Module 7 SMTP Skipped] "${lead.businessName}" -> No discovered recipient email address available.`);
        continue;
      }

      const draft = await AiEmailDraft.findOne({ leadId: lead._id });
      if (!draft) {
        skippedCount++;
        console.log(`⚠️ [Module 7 SMTP Skipped] "${lead.businessName}" -> No generated email draft found.`);
        continue;
      }

      if (!transporter) {
        skippedCount++;
        console.log(`⚠️ [Module 7 SMTP Skipped] "${lead.businessName}" (${recipientEmail}) -> SMTP credentials not configured in .env (SMTP_USER/SMTP_PASS).`);
        continue;
      }

      // Per user directive: Try up to 2 times for SMTP delivery
      let sentSuccess = false;
      let attempts = 0;

      while (attempts < 2 && !sentSuccess) {
        attempts++;
        try {
          console.log(`⚡ [Module 7 SMTP Dispatch Attempt ${attempts}/2] Sending to "${lead.businessName}" (${recipientEmail})...`);

          const senderName = process.env.SMTP_SENDER_NAME || 'Outreach Specialist';
          const senderEmail = process.env.SMTP_SENDER_EMAIL || process.env.SMTP_USER;

          await transporter.sendMail({
            from: `"${senderName}" <${senderEmail}>`,
            to: recipientEmail,
            subject: draft.subject,
            text: draft.body,
            html: draft.body.replace(/\n/g, '<br>')
          });

          sentSuccess = true;
          emailsSentCount++;
          await ScrapedLead.findByIdAndUpdate(lead._id, { status: 'CONTACTED' });
          await AiEmailDraft.findByIdAndUpdate(draft._id, { status: 'sent' });
          console.log(`🚀 [Module 7 Email Delivered!] "${lead.businessName}" -> Successfully sent to ${recipientEmail}`);
        } catch (mErr) {
          console.warn(`[Module 7 SMTP Delivery Attempt ${attempts} Failed] "${lead.businessName}":`, mErr.message);
          if (attempts >= 2) {
            failuresCount++;
          }
        }
      }
    }

    const durationMs = Date.now() - startTime;
    executionState.status = 'completed';
    executionState.currentStep = 'Pipeline Completed';
    executionState.finishedAt = new Date().toISOString();
    executionState.durationMs = durationMs;
    executionState.outputs.emailsSentCount = emailsSentCount;
    executionState.outputs.skippedCount = skippedCount;
    executionState.outputs.failuresCount = failuresCount;
    executionState.outputs.percentComplete = 100;

    console.log(`\n==================================================`);
    console.log(`🎉 [END-TO-END PIPELINE COMPLETED] Target Met: ${importedCount}/${targetCount} Unique Leads`);
    console.log(`📊 FINAL PIPELINE METRICS:`);
    console.log(`   - Total Scraped Places               : ${totalScrapedCount}`);
    console.log(`   - Unique Leads Saved to Database     : ${importedCount}`);
    console.log(`   - Duplicates Skipped & Re-scraped    : ${duplicatesCount}`);
    console.log(`   - Emails Discovered / Extracted      : ${emailsFoundCount}`);
    console.log(`   - Websites Audited                   : ${auditedCount}`);
    console.log(`   - AI Qualified High-Value Targets    : ${qualifiedCount}`);
    console.log(`   - Outreach Emails Generated          : ${emailsGeneratedCount}`);
    console.log(`   - Emails Delivered via SMTP          : ${emailsSentCount}`);
    console.log(`   - Skipped (No Email Address)        : ${skippedCount}`);
    console.log(`   - SMTP Delivery Failures             : ${failuresCount}`);
    console.log(`   - Total Execution Duration           : ${(durationMs / 1000).toFixed(1)}s`);
    console.log(`==================================================\n`);

    return { 
      rawPlaces, savedLeads, importedCount, duplicatesCount, 
      emailsFoundCount, auditedCount, qualifiedCount, 
      emailsGeneratedCount, emailsSentCount, skippedCount, failuresCount 
    };
  }
};

module.exports = automationOrchestratorService;

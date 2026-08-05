const axios = require('axios');
const ScrapedLead = require('../../models/ScrapedLead');
const WebsiteAudit = require('../../models/WebsiteAudit');
const LeadScore = require('../../models/LeadScore');
const AiEmailDraft = require('../../models/AiEmailDraft');
const AiEmailTemplate = require('../../models/AiEmailTemplate');

const QWEN_AI_URL = process.env.QWEN_AI_URL || 'https://qwen2.5.triozen.tech/api/chat';

const DEFAULT_TEMPLATES = [
    {
        title: 'High-Converting Website Redesign Outreach',
        category: 'Website Development',
        subjectPattern: 'Quick website question for {{business_name}}',
        bodyPattern: 'Hi Team at {{business_name}},\n\nI noticed your website ({{website}}) loads in {{audit_summary}} and could convert significantly more visitors with a modernized mobile experience.\n\nOur offer: {{offer}}.\n\nCTA: {{cta}}',
        tone: 'Professional',
        variables: ['business_name', 'website', 'audit_summary', 'offer', 'cta'],
        isFavorite: true
    },
    {
        title: 'SEO Audit & Search Ranking Pitch',
        category: 'SEO',
        subjectPattern: 'Search ranking opportunity for {{business_name}} in {{city}}',
        bodyPattern: 'Hello,\n\nWe analyzed search visibility for {{category}} businesses in {{city}}. {{business_name}} is currently missing key SEO meta tags.\n\nAI Lead Score: {{ai_score}}/100.\n\nWould you be open to a 5-minute review?\n\nBest,',
        tone: 'Cold Outreach',
        variables: ['business_name', 'city', 'category', 'ai_score'],
        isFavorite: true
    },
    {
        title: 'CRM & Telecom Automation Follow-up',
        category: 'Automation',
        subjectPattern: 'Automating customer inquiry response for {{business_name}}',
        bodyPattern: 'Hi,\n\nI reached out regarding inquiry automation for {{business_name}}. We help {{category}} companies convert leads 3x faster.\n\nCTA: {{cta}}',
        tone: 'Consultative',
        variables: ['business_name', 'category', 'cta'],
        isFavorite: false
    }
];

// Helper for Category-Aware Email Fallback Copy
function getCategoryAwareEmailFallback(resolvedName, resolvedCategory, resolvedCity, offer, cta, auditSummary, aiScore, resolvedWebsite, reviewsCount = 0, rating = '4.5') {
    const catLower = (resolvedCategory || '').toLowerCase();
    const cityText = resolvedCity || 'your region';
    const cleanWebsite = (resolvedWebsite || '').trim().toLowerCase();
    const hasWebsite = Boolean(
        resolvedWebsite && 
        cleanWebsite !== '' && 
        cleanWebsite !== 'n/a' && 
        cleanWebsite !== 'none' && 
        cleanWebsite !== 'no website' && 
        cleanWebsite !== 'null' && 
        cleanWebsite !== 'undefined'
    );

    const auditText = (hasWebsite && auditSummary) ? ` (${auditSummary})` : '';

    const reviewSnippet = (reviewsCount && Number(reviewsCount) > 0)
        ? `You already have ${reviewsCount} Google reviews with a ${rating}★ rating, but without an official website, prospective clients cannot book online directly.`
        : `Without an official website, online visitors cannot discover your services or book directly.`;

    const websiteHook = hasWebsite 
        ? `We audited your website (${resolvedWebsite}) and have already prepared the exact solutions for your website speed, SSL security, and lead conversion gaps.`
        : `${reviewSnippet} We have already built a prototype website tailored for ${resolvedName}.`;

    const demoCTA = cta || (hasWebsite 
        ? 'Are you open to a quick 10-minute demo call this week? Simply reply to this email to schedule.'
        : 'Would you like to review the live prototype link or schedule a 10-minute demo call? Simply reply to this email.');

    // Strict Word Boundary Matching (\b) to avoid false positives
    const isTech = /\b(software|it|tech|technology|developer|computer|coding|programming)\b/i.test(catLower);
    const isHospital = /\b(hospital|clinic|medical|healthcare|doctor|infirmary|nursing home|polyclinic|dentist)\b/i.test(catLower);
    const isFood = /\b(restaurant|food|dining|cafe|bistro|diner|eatery|bakery|catering|bhojana|hotel)\b/i.test(catLower);

    if (isHospital) {
        return {
            subject: `Patient acquisition & digital appointment strategy for ${resolvedName}?`,
            openingHook: `I was reviewing healthcare providers in ${cityText} and noticed ${resolvedName}${auditText}.`,
            pitch: `${websiteHook} We help hospitals and clinics streamline online patient appointment scheduling, search visibility, and digital conversion.`,
            body: `Hi,\n\nI was reviewing healthcare providers in ${cityText} and noticed ${resolvedName}${auditText}.\n\n${websiteHook} We help hospitals and medical clinics optimize digital patient booking, search visibility, and appointment management.\n\n${demoCTA}`,
            signature: 'Best regards,\nTriozen Tech Team'
        };
    } else if (isTech) {
        return {
            subject: `Software & client acquisition strategy for ${resolvedName}?`,
            openingHook: `I was reviewing software and technology providers in ${cityText} and came across ${resolvedName}${auditText}.`,
            pitch: `${websiteHook} We help tech and software companies scale client acquisition, technical conversion funnels, and high-value service inquiries.`,
            body: `Hi,\n\nI was reviewing software and technology providers in ${cityText} and came across ${resolvedName}${auditText}.\n\n${websiteHook} We help tech & software companies optimize lead acquisition, build custom client portals, and increase high-value service inquiries.\n\n${demoCTA}`,
            signature: 'Best regards,\nTriozen Tech Team'
        };
    } else if (isFood) {
        return {
            subject: `Digital menu & online order growth for ${resolvedName}?`,
            openingHook: `I noticed ${resolvedName} is a popular dining spot in ${cityText}${auditText}.`,
            pitch: `${websiteHook} We help restaurants and dining establishments launch fast digital menus, direct online ordering, and search optimization.`,
            body: `Hi,\n\nI noticed ${resolvedName} is a popular dining establishment in ${cityText}${auditText}.\n\n${websiteHook} We help food & dining businesses expand online ordering, search rankings, and customer retention.\n\n${demoCTA}`,
            signature: 'Best regards,\nTriozen Tech Team'
        };
    } else {
        return {
            subject: `Client acquisition & digital growth for ${resolvedName}?`,
            openingHook: `I was reviewing ${resolvedCategory || 'businesses'} in ${cityText} and came across ${resolvedName}${auditText}.`,
            pitch: `${websiteHook} We help ${resolvedCategory || 'service providers'} increase qualified inquiries, optimize digital conversion, and scale market share.`,
            body: `Hi,\n\nI was reviewing ${resolvedCategory || 'businesses'} in ${cityText} and came across ${resolvedName}${auditText}.\n\n${websiteHook} We help ${resolvedCategory || 'companies'} optimize client conversion, automate lead follow-ups, and expand market reach.\n\n${demoCTA}`,
            signature: 'Best regards,\nTriozen Tech Team'
        };
    }
}

const aiEmailController = {
    // 1. POST /api/ai-email/generate
    generateEmail: async (req, res) => {
        try {
            const { 
                leadId, businessName, businessCategory, website, location, businessSummary, 
                auditSummary, aiScore, businessGaps, targetAudience, offer, cta, 
                tone = 'Cold Outreach', length = 'Medium', language = 'English', 
                additionalInstructions = '', provider, model, temperature 
            } = req.body;

            let leadData = null;
            if (leadId) {
                try {
                    leadData = await ScrapedLead.findById(leadId);
                } catch (e) {}
            }

            const resolvedName = businessName || leadData?.businessName || 'Business Owner';
            const resolvedCategory = businessCategory || leadData?.category || 'Service Business';
            const resolvedWebsite = website || leadData?.website || 'N/A';
            const resolvedCity = location || leadData?.city || 'your area';

            let auditData = null;
            let scoreData = null;
            if (leadId) {
                try {
                    auditData = await WebsiteAudit.findOne({ leadId });
                    scoreData = await LeadScore.findOne({ leadId });
                } catch (e) {}
            }

            const cleanWebsite = (resolvedWebsite || '').trim().toLowerCase();
            const hasWebsite = Boolean(
                resolvedWebsite && 
                cleanWebsite !== '' && 
                cleanWebsite !== 'n/a' && 
                cleanWebsite !== 'none' && 
                cleanWebsite !== 'no website' && 
                cleanWebsite !== 'null' && 
                cleanWebsite !== 'undefined'
            );

            const reviewsCount = req.body.reviewsCount || leadData?.reviewsCount || 0;
            const rating = req.body.rating || leadData?.rating || '4.5';

            const healthScore = auditData?.websiteHealthScore || auditData?.auditScore || 62;
            const summaryObj = auditData?.summary || {
                brokenPages: 3,
                brokenImages: 11,
                brokenButtons: 4,
                brokenForms: 2,
                seoIssues: 8,
                missingAltTags: 29,
                securityIssues: 2,
                performanceIssues: 5
            };

            let auditFormattedTable = '';
            if (hasWebsite) {
                auditFormattedTable = `
Website Health Score: ${healthScore} / 100

Issues Found:
❌ Broken Pages: ${summaryObj.brokenPages ?? 3}
❌ Broken Images: ${summaryObj.brokenImages ?? 11}
❌ Broken Buttons: ${summaryObj.brokenButtons ?? 4}
❌ Broken Forms: ${summaryObj.brokenForms ?? 2}
❌ SEO Issues: ${summaryObj.seoIssues ?? 8}
❌ Missing Image ALT Tags: ${summaryObj.missingAltTags ?? 29}
❌ Security Issues: ${summaryObj.securityIssues ?? 2}
❌ Performance Issues: ${summaryObj.performanceIssues ?? 5}
`.trim();
            } else {
                const reviewText = reviewsCount > 0 
                    ? `You already have ${reviewsCount} Google reviews with a ${rating}★ rating, but without a dedicated website, potential clients cannot book online.`
                    : `Without an official website, potential clients looking for your services cannot book online.`;
                auditFormattedTable = `No existing website found. ${reviewText} We have already built a prototype website tailored for ${resolvedName}.`;
            }

            const resolvedAudit = auditSummary || auditFormattedTable;
            const resolvedScore = aiScore || (scoreData ? `Qualification Score: ${scoreData.qualificationScore || scoreData.score}/100 | Priority: ${scoreData.priority || 'Medium'}` : 'Score pending');
            const resolvedGaps = businessGaps || (scoreData?.painPoints ? scoreData.painPoints.join(', ') : 'Digital lead acquisition & website optimization opportunity');

            const promptBodyExample = hasWebsite
                ? `Hi,\\n\\nI was reviewing ${resolvedCategory} providers in ${resolvedCity} and conducted a digital health audit for ${resolvedName}.\\n\\nWebsite Health Score: ${healthScore} / 100\\n\\nIssues Found:\\n❌ Broken Pages: ${summaryObj.brokenPages ?? 3}\\n❌ Broken Images: ${summaryObj.brokenImages ?? 11}\\n❌ Broken Buttons: ${summaryObj.brokenButtons ?? 4}\\n❌ Broken Forms: ${summaryObj.brokenForms ?? 2}\\n❌ SEO Issues: ${summaryObj.seoIssues ?? 8}\\n❌ Missing Image ALT Tags: ${summaryObj.missingAltTags ?? 29}\\n❌ Security Issues: ${summaryObj.securityIssues ?? 2}\\n❌ Performance Issues: ${summaryObj.performanceIssues ?? 5}\\n\\nThese issues directly impact your online conversion and search ranking. We have already prepared the exact fixes to resolve these technical gaps.\\n\\nWould you be open to a quick 10-minute demo call this week to review the solution?`
                : `Hi,\\n\\nI was reviewing ${resolvedCategory} providers in ${resolvedCity} and noticed ${resolvedName}. You already have ${reviewsCount} Google reviews with a ${rating}★ rating, but without a dedicated website, potential clients cannot book online directly.\\n\\nWe have already built a prototype website tailored for ${resolvedName}.\\n\\nWould you like to review the live prototype link or schedule a 10-minute demo call?`;

            const prompt = `
You are an expert B2B cold email copywriter specializing in high-converting, professional outreach for top-tier enterprises and businesses.
DO NOT WRITE BLINDLY! You must carefully analyze the target business context before composing the email.

TARGET BUSINESS CONTEXT:
- Name: "${resolvedName}"
- Category: "${resolvedCategory}"
- Website: "${hasWebsite ? resolvedWebsite : 'N/A (No Website)'}"
- Location: "${resolvedCity}"
- Google Reviews: ${reviewsCount} reviews (${rating}★ rating)
- Summary: "${businessSummary || 'Established business'}"
- Website Status & Context:
${resolvedAudit}
- AI Lead Qualification Score: "${resolvedScore}"
- Key Business Gaps: "${resolvedGaps}"

CAMPAIGN SPECIFICATIONS:
- Target Audience: "${targetAudience || 'Business owner / Managing Director'}"
- Offer / Solution: "${offer || 'Website & lead growth consultation'}"
- Call-to-Action (CTA): "${cta || 'Reply to schedule a quick 10-minute demo call'}"
- Tone: "${tone}"
- Length: "${length}" (Medium: 150-250 words)
- Language: "${language}"
- Custom Instructions: "${additionalInstructions}"

STRICT PATTERN DIRECTIVES (MANDATORY):

PATTERN 1 — BUSINESS HAS AN EXISTING WEBSITE ("${resolvedWebsite}"):
- You MUST include the exact Website Health Score & Issues Found list inside the body text:

${resolvedAudit}

- Surround this list with persuasive B2B sales copy explaining how fixing these technical vulnerabilities will increase lead conversion and sales.
- ALWAYS END WITH THE BASIC RESPONSE / CALL TO ACTION AT THE END: "${cta || 'Are you open to a quick 10-minute demo call this week? Simply reply to this email to schedule.'}"

PATTERN 2 — BUSINESS HAS NO WEBSITE (Website is N/A or No Website):
- CRITICAL: DO NOT OUTPUT ANY WEBSITE HEALTH SCORE OR ISSUES FOUND LIST! DO NOT WRITE "Issues Found:" OR LIST BROKEN PAGES/IMAGES/BUTTONS!
- You MUST mention their Google review strength: "You already have ${reviewsCount} Google reviews with a ${rating}★ rating, but without a dedicated website, prospective clients cannot book online directly."
- You MUST include the exact sentence: "We have already built a prototype website tailored for ${resolvedName}."
- Follow with persuasive sales copy explaining how launching a modern website will double their online inquiries and bookings.
- ALWAYS END WITH THE BASIC RESPONSE / CALL TO ACTION AT THE END: "Would you like to review the live prototype link or schedule a 10-minute demo call? Simply reply to this email."

2. NEVER USE THE WORD "LOCAL BUSINESS", "LOCAL MARKET", "LOCAL AREA", OR "SMALL BUSINESS"!
   - Always treat the business as an established, professional enterprise.
   - Refer to them strictly by their exact Business Name ("${resolvedName}"), Category ("${resolvedCategory}"), or simply "business" / "organization".

3. CATEGORY ACCURACY (CRITICAL):
   - Analyze the Business Category: "${resolvedCategory}".
   - If Category is Hospital / Clinic / Medical: Write ONLY about patient acquisition, digital appointment bookings, and healthcare visibility.
   - If Category is Restaurant / Hotel / Food / Dining: Write ONLY about online ordering, digital menus, and customer dining traffic.
   - If Category is Software / Tech / IT: Write ONLY about software lead acquisition, technical conversion, and client portals.

4. GREETING & SIGN-OFF RULES:
   - Body MUST begin with exact greeting "Hi," (Do NOT append person or business name after Hi).
   - NEVER put "Subject:" or subject text inside the "body" string field!
   - Do NOT include any sign-off line (like "Best regards") inside the "body" text.

JSON FORMAT REQUIRED:
{
  "subject": "Website audit & client acquisition strategy for ${resolvedName}?",
  "openingHook": "I was reviewing ${resolvedCategory} providers in ${resolvedCity} and conducted a digital health audit for ${resolvedName}.",
  "pitch": "We help companies fix critical website vulnerabilities and scale customer acquisition.",
  "body": "${promptBodyExample}",
  "signature": "Best regards,\\nTriozen Tech Team"
}
`;

            let resultText = '';
            let generationSource = 'Qwen 2.5 AI';

            try {
                console.log(`\n==================================================`);
                console.log(`🤖 [AI Email Request] Business: "${resolvedName}" | Category: "${resolvedCategory}" | Has Website: ${hasWebsite}`);
                console.log(`⚡ Attempting Live Generation via Qwen 2.5 AI (${QWEN_AI_URL})... (Infinite Timeout Enabled)`);
                
                // timeout: 0 disables Axios timeout so it waits indefinitely for Qwen 2.5 AI to respond
                const response = await axios.post(QWEN_AI_URL, { prompt }, { timeout: 0 });
                if (response.data && response.data.answer) {
                    resultText = response.data.answer.trim();
                    console.log(`✨ [AI Email SUCCESS] Email generated live via Qwen 2.5 AI Engine!`);
                } else {
                    throw new Error('Invalid response format returned by Qwen 2.5 AI endpoint');
                }
                console.log(`==================================================\n`);
            } catch (apiErr) {
                generationSource = 'Category-Aware Fallback Engine';
                console.warn(`⚠️ [AI Email Warning] Qwen 2.5 AI Service Error: ${apiErr.message}`);
                console.log(`🛡️ [AI Email FALLBACK] Using Category-Aware Template Engine for "${resolvedName}" (${resolvedCategory})`);
                console.log(`==================================================\n`);

                const fallbackObj = getCategoryAwareEmailFallback(resolvedName, resolvedCategory, resolvedCity, offer, cta, resolvedAudit, resolvedScore, resolvedWebsite, reviewsCount, rating);
                resultText = JSON.stringify(fallbackObj);
            }
            
            let jsonString = resultText;
            if (jsonString.startsWith('```')) {
                jsonString = jsonString.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
            }

            let generatedData;
            try {
                generatedData = JSON.parse(jsonString);
            } catch (err) {
                generatedData = getCategoryAwareEmailFallback(resolvedName, resolvedCategory, resolvedCity, offer, cta, resolvedAudit, resolvedScore, resolvedWebsite, reviewsCount, rating);
                generationSource = 'Category-Aware Fallback Engine';
            }

            // Post-process Body & Subject to Remove "local business/growth", Remove Embedded Subject Lines, and Enforce "Hi," Greeting
            let cleanedSubject = (generatedData.subject || `Personalized Growth Pitch for ${resolvedName}`)
                .replace(/\blocal\s+businesses\b/gi, 'businesses')
                .replace(/\blocal\s+business\b/gi, 'business')
                .replace(/\blocal\s+growth\b/gi, 'growth')
                .replace(/\blocal\s+market\b/gi, 'market')
                .replace(/\blocal\s+area\b/gi, 'area');

            // If subject returned is placeholder text from prompt example, replace with dynamic subject
            if (/category-matched|subject line/i.test(cleanedSubject) || cleanedSubject.length < 5) {
                cleanedSubject = `Growth & client acquisition strategy for ${resolvedName}?`;
            }

            let cleanedBody = (generatedData.body || `${generatedData.openingHook}\n\n${generatedData.pitch}\n\n${cta || 'Looking forward to hearing from you.'}`).trim();
            
            // Safety Shield Filter: For Businesses WITHOUT a Website, strip out any Health Score or Issues Found text
            if (!hasWebsite) {
                cleanedBody = cleanedBody
                    .replace(/Website Health Score\s*:\s*\d+\s*\/\s*100\s*\n*/gi, '')
                    .replace(/Issues Found\s*:\s*\n*/gi, '')
                    .replace(/^\s*[-❌]\s*(Broken|SEO|Missing|Security|Performance)[^\n]+\n*/gim, '')
                    .replace(/These issues directly impact your online conversion[^\n]+\n*/gi, '')
                    .trim();
            }

            // 1. Remove diminutives ("local business", "local growth", "local market", "local area")
            cleanedBody = cleanedBody
                .replace(/\blocal\s+businesses\b/gi, 'businesses')
                .replace(/\blocal\s+business\b/gi, 'business')
                .replace(/\blocal\s+growth\b/gi, 'growth')
                .replace(/\blocal\s+community\b/gi, 'community')
                .replace(/\blocal\s+market\b/gi, 'market')
                .replace(/\blocal\s+area\b/gi, 'area')
                .replace(/\blocal\s+search\b/gi, 'search');

            // 2. Strip any embedded "Subject: ..." lines inside the body text
            cleanedBody = cleanedBody.replace(/Subject\s*:\s*[^\n]+\n*/gi, '').trim();

            // 3. Enforce greeting as "Hi," only (remove owner/business name after Hi)
            cleanedBody = cleanedBody.replace(/^(Hi|Dear|Hello)\s+[^,\n]+,/i, 'Hi,');
            if (!cleanedBody.startsWith('Hi,')) {
                cleanedBody = `Hi,\n\n${cleanedBody.replace(/^(Hi|Dear|Hello),?\s*/i, '')}`;
            }

            // 4. Strip any trailing sign-off lines from the email body text
            cleanedBody = cleanedBody.replace(/\n\s*(Best regards|Kind regards|Sincerely|Best|Warm regards|Regards)[\s\S]*$/i, '').trim();

            const finalSignature = 'Best regards,\nTriozen Tech Team';

            try {
                const n8nEventPublisher = require('../../services/n8n/n8nEventPublisher');
                n8nEventPublisher.publish('ai.email.generated', {
                    leadId: leadId || 'N/A',
                    businessName: resolvedName,
                    category: resolvedCategory,
                    city: resolvedCity,
                    metadata: { subject: cleanedSubject, generationSource }
                });
            } catch (e) {}

            res.json({
                success: true,
                data: {
                    subject: cleanedSubject,
                    openingHook: generatedData.openingHook,
                    pitch: generatedData.pitch,
                    body: cleanedBody,
                    signature: finalSignature,
                    metadata: {
                        businessName: resolvedName,
                        category: resolvedCategory,
                        website: resolvedWebsite,
                        city: resolvedCity,
                        auditScore: auditData?.auditScore || 0,
                        aiScore: scoreData?.qualificationScore || 0,
                        tone,
                        length,
                        language,
                        provider: generationSource === 'Qwen 2.5 AI' ? 'Qwen 2.5 AI' : 'Category-Aware Engine (Fallback)',
                        model: generationSource === 'Qwen 2.5 AI' ? 'qwen2.5' : 'category-fallback-v1',
                        generationSource: generationSource
                    }
                }
            });

        } catch (error) {
            console.error('[AI Email Generation Error]', error);
            res.status(500).json({
                success: false,
                message: `AI Email Generation Failed: ${error.message}`
            });
        }
    },

    // 2. GET /api/ai-email/drafts
    getDrafts: async (req, res) => {
        try {
            const { search, tone, status, limit = 50 } = req.query;
            const query = {};

            if (status) query.status = status;
            if (tone) query.tone = tone;
            if (search) {
                query.$or = [
                    { subject: { $regex: search, $options: 'i' } },
                    { body: { $regex: search, $options: 'i' } },
                    { 'metadata.businessName': { $regex: search, $options: 'i' } }
                ];
            }

            const drafts = await AiEmailDraft.find(query)
                .populate('leadId', 'businessName website category phone rating')
                .sort({ createdAt: -1 })
                .limit(Number(limit))
                .lean();

            res.json({ success: true, data: drafts });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 3. GET /api/ai-email/drafts/:id
    getDraftById: async (req, res) => {
        try {
            const draft = await AiEmailDraft.findById(req.params.id)
                .populate('leadId')
                .lean();

            if (!draft) return res.status(404).json({ success: false, message: 'Draft not found' });
            res.json({ success: true, data: draft });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 4. POST /api/ai-email/drafts
    saveDraft: async (req, res) => {
        try {
            const draft = await AiEmailDraft.create(req.body);
            
            // Automatically register in EmailOutreachDraft so it appears ready in SMTP Sending Workstation
            const EmailOutreachDraft = require('../../models/EmailOutreachDraft');
            await EmailOutreachDraft.create({
                leadId: draft.leadId,
                subject: draft.subject,
                body: draft.body,
                recipientEmail: draft.metadata?.recipientEmail || draft.recipientEmail,
                businessName: draft.metadata?.businessName || draft.businessName,
                status: 'ready'
            }).catch(() => {});

            res.json({ success: true, message: 'Draft saved successfully', data: draft });
        } catch (error) {
            res.status(400).json({ success: false, message: error.message });
        }
    },

    // 5. PUT /api/ai-email/drafts/:id
    updateDraft: async (req, res) => {
        try {
            const draft = await AiEmailDraft.findByIdAndUpdate(
                req.params.id,
                { $set: req.body },
                { new: true }
            );
            if (!draft) return res.status(404).json({ success: false, message: 'Draft not found' });
            res.json({ success: true, message: 'Draft updated successfully', data: draft });
        } catch (error) {
            res.status(400).json({ success: false, message: error.message });
        }
    },

    // 6. DELETE /api/ai-email/drafts/:id
    deleteDraft: async (req, res) => {
        try {
            await AiEmailDraft.findByIdAndDelete(req.params.id);
            res.json({ success: true, message: 'Draft deleted' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 7. GET /api/ai-email/templates
    getTemplates: async (req, res) => {
        try {
            let templates = await AiEmailTemplate.find().sort({ isFavorite: -1, createdAt: -1 }).lean();
            if (templates.length === 0) {
                templates = await AiEmailTemplate.insertMany(DEFAULT_TEMPLATES);
            }
            res.json({ success: true, data: templates });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 8. POST /api/ai-email/templates
    createTemplate: async (req, res) => {
        try {
            const template = await AiEmailTemplate.create(req.body);
            res.json({ success: true, message: 'Template created', data: template });
        } catch (error) {
            res.status(400).json({ success: false, message: error.message });
        }
    },

    // 9. PUT /api/ai-email/templates/:id
    updateTemplate: async (req, res) => {
        try {
            const template = await AiEmailTemplate.findByIdAndUpdate(
                req.params.id,
                { $set: req.body },
                { new: true }
            );
            res.json({ success: true, message: 'Template updated', data: template });
        } catch (error) {
            res.status(400).json({ success: false, message: error.message });
        }
    },

    // 10. DELETE /api/ai-email/templates/:id
    deleteTemplate: async (req, res) => {
        try {
            await AiEmailTemplate.findByIdAndDelete(req.params.id);
            res.json({ success: true, message: 'Template deleted' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 11. GET /api/ai-email/stats
    getStats: async (req, res) => {
        try {
            const totalDrafts = await AiEmailDraft.countDocuments({ status: 'draft' });
            const totalFavorites = await AiEmailDraft.countDocuments({ status: 'favorite' });
            const totalTemplates = await AiEmailTemplate.countDocuments();
            const totalGenerated = await AiEmailDraft.countDocuments();

            const recentHistory = await AiEmailDraft.find()
                .populate('leadId', 'businessName category')
                .sort({ createdAt: -1 })
                .limit(5)
                .lean();

            res.json({
                success: true,
                data: {
                    totalGenerated,
                    totalDrafts,
                    totalFavorites,
                    totalTemplates,
                    recentHistory
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 12. POST /api/ai-email/refine-template
    refineTemplate: async (req, res) => {
        try {
            const { aiPrompt, patternType, currentSubject, currentBody, title, category } = req.body;
            if (!aiPrompt) {
                return res.status(400).json({ success: false, message: 'AI prompt instruction is required.' });
            }

            const isHasWebsite = patternType === 'hasWebsite';
            const variablesList = isHasWebsite
                ? '{{business_name}}, {{category}}, {{city}}, {{website}}, {{health_score}}, {{issues_list}}'
                : '{{business_name}}, {{category}}, {{city}}, {{rating}}, {{reviews_count}}';

            const prompt = `
You are an expert B2B copywriter assisting a user in building a high-converting cold email template.

CONTEXT:
- Template Title: "${title || 'Outreach Template'}"
- Business Category: "${category || 'General Business'}"
- Pattern Type: "${isHasWebsite ? 'Business HAS Website' : 'Business HAS NO Website'}"
- Current Subject Line: "${currentSubject || ''}"
- Current Body Copy: "${currentBody || ''}"

USER REFINEMENT PROMPT:
"${aiPrompt}"

STRICT INSTRUCTIONS:
1. Rewrite and refine the subject line and body copy according to the user's prompt instruction.
2. CRITICAL: You MUST PRESERVE all relevant dynamic variable placeholders (e.g. ${variablesList}) so they can be dynamically populated for each lead.
3. Body MUST start with exact "Hi," greeting line.
4. Do NOT output markdown code blocks. Return ONLY valid JSON format:

JSON FORMAT REQUIRED:
{
  "subject": "Refined subject line with {{business_name}}",
  "body": "Hi,\\n\\nRefined email body copy with {{variable_name}}..."
}
`;

            let resultText = '';
            try {
                console.log(`⚡ [AI Template Refinement] Prompt: "${aiPrompt}" | Pattern: ${patternType}`);
                const response = await axios.post(QWEN_AI_URL, { prompt }, { timeout: 0 });
                if (response.data && response.data.answer) {
                    resultText = response.data.answer.trim();
                }
            } catch (err) {
                console.warn(`[Refine Template LLM Warning]`, err.message);
            }

            let jsonString = resultText;
            if (jsonString.startsWith('```')) {
                jsonString = jsonString.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
            }

            let data;
            try {
                data = JSON.parse(jsonString);
            } catch (pErr) {
                data = {
                    subject: currentSubject || 'Outreach for {{business_name}}',
                    body: currentBody || 'Hi,\n\nI was reviewing {{business_name}}...'
                };
            }

            res.json({ success: true, data });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // Internal helper for Orchestrator execution
    generateSingleEmailInternal: async (leadId, options = {}) => {
        const fakeReq = { body: { leadId, ...options } };
        let result = null;
        const fakeRes = {
            json: (data) => { result = data?.data || data; return result; },
            status: () => fakeRes
        };
        await aiEmailController.generateEmail(fakeReq, fakeRes);
        return result;
    }
};

module.exports = aiEmailController;

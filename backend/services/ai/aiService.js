const axios = require('axios');
const ScrapedLead = require('../../models/ScrapedLead');
const WebsiteAudit = require('../../models/WebsiteAudit');
const LeadScore = require('../../models/LeadScore');

const QWEN_AI_URL = process.env.QWEN_AI_URL || 'https://qwen2.5.triozen.tech/api/chat';

// Helper to compute real, dynamic technical gaps based on actual website audit or missing website state
function computeDynamicPainPoints(lead, audit) {
    const painPoints = [];
    const hasWebsite = Boolean(lead.website && lead.website.trim() !== '' && lead.website.toLowerCase() !== 'no website');

    if (!hasWebsite) {
        painPoints.push('No official website domain');
        painPoints.push('Missing digital appointment & lead capture portal');
        if ((lead.reviewsCount || 0) > 10) {
            painPoints.push(`High customer review volume (${lead.reviewsCount} reviews) but zero web conversion site`);
        }
        return painPoints;
    }

    // Has website -> Evaluate real audit metrics
    if (audit) {
        if (audit.security && !audit.security.hasSsl) {
            painPoints.push('Missing SSL security certificate');
        }
        if (audit.performance && audit.performance.loadTimeMs > 3000) {
            painPoints.push(`Slow page load speed (${Math.round(audit.performance.loadTimeMs / 1000)}s load time)`);
        }
        if (audit.seo && audit.seo.missingMeta) {
            painPoints.push('Missing Google search SEO meta tags');
        }
        if (audit.conversion && !audit.conversion.hasCTA) {
            painPoints.push('No primary lead conversion CTA button');
        }
        if (audit.conversion && !audit.conversion.hasBookingSystem) {
            painPoints.push('Missing online appointment booking system');
        }
    }

    if (painPoints.length === 0) {
        painPoints.push('Website optimization & local search ranking opportunity');
        painPoints.push('Mobile lead conversion enhancements');
    }

    return painPoints;
}

// Helper to compute dynamic lead qualification score
function computeDynamicScore(lead, audit, painPoints) {
    const hasWebsite = Boolean(lead.website && lead.website.trim() !== '' && lead.website.toLowerCase() !== 'no website');

    if (!hasWebsite) {
        // Established businesses with many reviews but NO website are HOT sales opportunities (Score: 80 - 90)
        if ((lead.reviewsCount || 0) >= 20 || (lead.rating || 0) >= 4.0) {
            return { score: 85, priority: 'High' };
        }
        return { score: 70, priority: 'Medium' };
    }

    // Has website -> Base score on inverse of audit score (lower audit score = higher sales vulnerability)
    const auditScore = audit?.auditScore || 50;
    let qualificationScore = 100 - Math.round(auditScore * 0.4); // e.g. Audit 40 -> Score 84 (High priority)

    if (painPoints.length >= 3) qualificationScore = Math.max(qualificationScore, 80);

    const priority = qualificationScore >= 80 ? 'High' : qualificationScore >= 60 ? 'Medium' : 'Low';
    return { score: Math.min(95, Math.max(40, qualificationScore)), priority };
}

const aiService = {
    calculateScore: async (leadId) => {
        const lead = await ScrapedLead.findById(leadId);
        if (!lead) throw new Error('Lead not found');

        const audit = await WebsiteAudit.findOne({ leadId }) || {};
        const hasWebsite = Boolean(lead.website && lead.website.trim() !== '' && lead.website.toLowerCase() !== 'no website');
        const dynamicPainPoints = computeDynamicPainPoints(lead, audit);
        const dynamicScoreObj = computeDynamicScore(lead, audit, dynamicPainPoints);

        console.log(`\n==================================================`);
        console.log(`🤖 [AI Lead Scoring Request] Lead: "${lead.businessName}" (ID: ${lead._id})`);
        console.log(`📂 Category: "${lead.category || 'N/A'}" | Rating: ${lead.rating || 'N/A'} (${lead.reviewsCount || 0} reviews)`);
        console.log(`🌐 Website Status: ${hasWebsite ? `Active (${lead.website})` : 'NO WEBSITE ASSOCIATED'}`);
        if (hasWebsite && audit) {
            console.log(`📊 Programmatic Audit Data: AuditScore=${audit.auditScore || 0}/100, LoadTime=${audit.performance?.loadTimeMs || 0}ms, SSL=${audit.security?.hasSsl ? 'VALID' : 'MISSING'}`);
        }
        console.log(`🔍 Calculated Dynamic Gaps:`, dynamicPainPoints);
        console.log(`⚡ Sending Scoring Prompt to Qwen 2.5 AI (${QWEN_AI_URL})... (Infinite Timeout Enabled)`);

        const prompt = `
            Perform an AI analysis and B2B lead qualification for the following business:
            - Business Name: ${lead.businessName}
            - Business Category: ${lead.category || 'Service Business'}
            - Google Rating: ${lead.rating || 'N/A'} (${lead.reviewsCount || 0} customer reviews)
            - Address / Location: ${lead.address || 'N/A'}
            - Website URL: ${hasWebsite ? lead.website : 'NO WEBSITE (Prospect needs a new website)'}
            
            PROGRAMMATIC AUDIT METRICS & KNOWN GAPS:
            - Has Official Website: ${hasWebsite ? 'YES' : 'NO'}
            - Calculated Gaps: ${dynamicPainPoints.join('; ')}
            - Programmatic Audit Score: ${hasWebsite ? (audit.auditScore || 50) + '/100' : 'N/A (No website)'}
            
            PROHIBITED WORDS & GUIDELINES:
            1. NEVER use the phrase "local business", "local market", "local area", or "small business"! Treat the prospect as a professional, high-stature enterprise.
            2. IF Prospect HAS NO WEBSITE: DO NOT state "Slow page load time" or "Missing SSL certificate". Instead, cite "No official website domain" and "Missing digital lead booking".
            
            Output ONLY a JSON object matching this exact structure:
            {
              "score": ${dynamicScoreObj.score},
              "priority": "${dynamicScoreObj.priority}",
              "painPoints": ${JSON.stringify(dynamicPainPoints)},
              "valueProposition": "We help ${lead.category || 'companies'} build modern digital experiences and scale customer acquisition.",
              "emailContext": {
                 "subjectDraft": "Growth & digital strategy for ${lead.businessName}?",
                 "openingHook": "I was researching ${lead.category || 'businesses'} and noticed ${lead.businessName}.",
                 "pitch": "We help ${lead.category || 'organizations'} optimize online customer acquisition."
              }
            }
        `;

        try {
            // timeout: 0 disables Axios timeout so it waits indefinitely for Qwen 2.5 AI response
            const response = await axios.post(QWEN_AI_URL, { prompt }, { timeout: 0 });
            let text = response.data?.answer || '';
            if (text.startsWith('```')) {
                text = text.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
            }

            let jsonResult;
            try {
                jsonResult = JSON.parse(text);
                // Ensure painPoints are non-empty and accurate
                if (!jsonResult.painPoints || !Array.isArray(jsonResult.painPoints) || jsonResult.painPoints.length === 0) {
                    jsonResult.painPoints = dynamicPainPoints;
                }
            } catch (pErr) {
                console.warn(`⚠️ [AI Lead Scoring] JSON Parse Fallback for "${lead.businessName}": using calculated dynamic metrics.`);
                jsonResult = {
                    score: dynamicScoreObj.score,
                    priority: dynamicScoreObj.priority,
                    painPoints: dynamicPainPoints,
                    valueProposition: `We help ${lead.category || 'businesses'} scale customer acquisition and digital conversion.`,
                    emailContext: {
                        subjectDraft: `Growth strategy for ${lead.businessName}?`,
                        openingHook: `I was reviewing ${lead.category || 'businesses'} and noticed ${lead.businessName}.`,
                        pitch: `We help ${lead.category || 'organizations'} convert online inquiries into loyal clients.`
                    }
                };
            }

            console.log(`✨ [AI Lead Scoring SUCCESS] Scored "${lead.businessName}": ${jsonResult.score}/100 (${jsonResult.priority} Priority)`);
            console.log(`📌 Gaps Identified:`, jsonResult.painPoints);
            console.log(`==================================================\n`);

            const scoreData = {
                leadId: lead._id,
                score: jsonResult.score || dynamicScoreObj.score,
                priority: jsonResult.priority || dynamicScoreObj.priority,
                painPoints: jsonResult.painPoints,
                valueProposition: jsonResult.valueProposition || '',
                emailContext: jsonResult.emailContext || {}
            };

            const savedScore = await LeadScore.findOneAndUpdate(
                { leadId },
                scoreData,
                { upsert: true, new: true }
            );

            // Update scraped lead priorities
            lead.priority = jsonResult.priority || dynamicScoreObj.priority;
            lead.scoringStatus = 'Scored';
            await lead.save();

            return savedScore;
        } catch (error) {
            console.error('❌ [AI Service] Qwen 2.5 AI scoring error:', error.message);
            // Save calculated dynamic score even if external AI network call fails
            const scoreData = {
                leadId: lead._id,
                score: dynamicScoreObj.score,
                priority: dynamicScoreObj.priority,
                painPoints: dynamicPainPoints,
                valueProposition: `We help ${lead.category || 'companies'} optimize client acquisition and digital presence.`,
                emailContext: {
                    subjectDraft: `Growth strategy for ${lead.businessName}?`,
                    openingHook: `I was reviewing ${lead.category || 'businesses'} and noticed ${lead.businessName}.`,
                    pitch: `We help ${lead.category || 'organizations'} expand market reach.`
                }
            };
            const savedScore = await LeadScore.findOneAndUpdate(
                { leadId },
                scoreData,
                { upsert: true, new: true }
            );
            lead.priority = dynamicScoreObj.priority;
            lead.scoringStatus = 'Scored';
            await lead.save();

            console.log(`🛡️ [AI Lead Scoring Saved via Dynamic Metrics] Scored "${lead.businessName}": ${savedScore.score}/100`);
            console.log(`==================================================\n`);
            return savedScore;
        }
    },

    generatePersonalizedDraft: async (leadId, customInstruction = '') => {
        const lead = await ScrapedLead.findById(leadId);
        if (!lead) throw new Error('Lead not found');

        const score = await LeadScore.findOne({ leadId });
        if (!score) throw new Error('Lead must be scored before generating a draft. Please score the lead first.');

        console.log(`🤖 [AI Outreach Draft] Calling Qwen 2.5 AI for "${lead.businessName}"... (Infinite Timeout Enabled)`);

        const prompt = `
            You are a skilled cold outreach copywriter. Write a highly personalized, non-spammy, conversion-focused B2B cold email to:
            - Business Name: ${lead.businessName}
            - Target Category: ${lead.category || 'N/A'}
            - Key Pain Points Identified: ${score.painPoints ? score.painPoints.join(', ') : 'Digital growth'}
            - Value Proposition: ${score.valueProposition || 'Website & lead optimization'}
            
            Subject Draft Idea: ${score.emailContext?.subjectDraft || 'Growth inquiry'}
            Opening Hook Idea: ${score.emailContext?.openingHook || 'Hi,'}
            Pitch Idea: ${score.emailContext?.pitch || 'We help businesses grow'}

            PROHIBITED WORDS:
            NEVER use "local business", "local market", or "small business". Always treat them as an established enterprise.
            
            ${customInstruction ? `User Instructions: "${customInstruction}"` : ''}
            
            Output ONLY a JSON response:
            {
              "subject": "Final subject line",
              "body": "Hi,\\n\\nFormatted body ending cleanly after CTA."
            }
        `;

        try {
            // timeout: 0 disables Axios timeout so it waits indefinitely for Qwen 2.5 AI response
            const response = await axios.post(QWEN_AI_URL, { prompt }, { timeout: 0 });
            let text = response.data?.answer || '';
            if (text.startsWith('```')) {
                text = text.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
            }
            return JSON.parse(text);
        } catch (error) {
            console.error('❌ [AI Service] Qwen 2.5 draft copy generation failed:', error.message);
            return {
                subject: `Growth & client acquisition strategy for ${lead.businessName}?`,
                body: `Hi,\n\nI was reviewing ${lead.category || 'businesses'} in your region and noticed ${lead.businessName}.\n\nWe help companies optimize client acquisition, automate lead follow-ups, and scale market reach.\n\nAre you open to a quick 10-minute demo call this week? Simply reply to this email.`
            };
        }
    }
};

module.exports = aiService;

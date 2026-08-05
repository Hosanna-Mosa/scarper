const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const ScrapedLead = require('../models/ScrapedLead');
const auditService = require('../services/audit/auditService');
const aiService = require('../services/ai/aiService');

const runTest = async () => {
    try {
        const uri = process.env.MONGODB_URI;
        if (!uri) {
            console.error('❌ MONGODB_URI is not defined in backend/.env');
            process.exit(1);
        }

        console.log('🔄 Connecting to MongoDB...');
        await mongoose.connect(uri);
        console.log('✅ Connected to MongoDB.');

        // Find a lead that has a website
        let lead = await ScrapedLead.findOne({ website: { $ne: null } });

        if (!lead) {
            console.log('ℹ️ No lead with a website found in database. Creating a mock lead...');
            lead = await ScrapedLead.create({
                source: 'GoogleMaps',
                jobId: 'test-job-123',
                businessName: 'Triozen Web Solutions',
                phone: '1234567890',
                website: 'https://triozen.tech',
                hasWebsite: true,
                address: 'Hyderabad, India',
                rating: '4.8',
                category: 'Software Company',
                reviewsCount: 150
            });
            console.log(`✅ Mock lead created: ${lead.businessName} (ID: ${lead._id})`);
        } else {
            console.log(`✅ Found lead in database: ${lead.businessName} (ID: ${lead._id}, URL: ${lead.website})`);
        }

        // Step 1: Perform Website Audit
        console.log(`\n🔄 Triggering website audit for: ${lead.website}...`);
        const auditResult = await auditService.performAudit(lead._id);
        console.log('✅ Website audit completed successfully:');
        console.log(`Domain: ${auditResult.domain}`);
        console.log(`Programmatic Score: ${auditResult.auditScore}/100`);
        console.log(`SEO Title: "${auditResult.seo.title}"`);
        console.log(`Technologies: ${auditResult.presence.technologies.join(', ') || 'None detected'}`);
        console.log(`SSL Secure: ${auditResult.security.hasSsl ? 'YES' : 'NO'}`);

        // Step 2: Perform AI Scoring via Gemini
        if (process.env.GEMINI_API_KEY) {
            console.log(`\n🔄 Triggering Gemini AI Lead Scoring for: ${lead.businessName}...`);
            const scoreResult = await aiService.calculateScore(lead._id);
            console.log('✅ AI Lead scoring completed successfully:');
            console.log(`AI Score: ${scoreResult.score}/100`);
            console.log(`Priority Tier: ${scoreResult.priority}`);
            console.log(`Key Pain Points: ${scoreResult.painPoints.join(', ')}`);
            console.log(`Tailored Pitch: "${scoreResult.valueProposition}"`);
            console.log(`Outreach Subject: "${scoreResult.emailContext.subjectDraft}"`);
        } else {
            console.log('\n⚠️ GEMINI_API_KEY is not configured in .env. Skipping AI scoring validation.');
        }

        console.log('\n🎉 Verification completed successfully!');
        process.exit(0);
    } catch (err) {
        console.error('\n❌ Verification failed:', err.message);
        process.exit(1);
    }
};

runTest();

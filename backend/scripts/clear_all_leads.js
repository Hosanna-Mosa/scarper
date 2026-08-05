require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');

const ScrapedLead = require('../models/ScrapedLead');
const RawLeadPool = require('../models/RawLeadPool');
const WebsiteAudit = require('../models/WebsiteAudit');
const LeadScore = require('../models/LeadScore');
const AiEmailDraft = require('../models/AiEmailDraft');
const EmailOutreachDraft = require('../models/EmailOutreachDraft');
const EmailDeliveryLog = require('../models/EmailDeliveryLog');
const ScrapeJob = require('../models/ScrapeJob');
const OutreachHistory = require('../models/OutreachHistory');
const Deal = require('../models/Deal');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://hosannaking2019_db_user:XokU3rl9fODMWmIk@cluster0.h0pl91a.mongodb.net/?appName=Cluster0';

async function clearAllLeadsData() {
    console.log('==================================================');
    console.log('🗑️  DATABASE PURGE UTILITY - TRIOZEN LEAD HARVEST');
    console.log('==================================================\n');
    
    try {
        console.log('⚡ Connecting to MongoDB database...');
        await mongoose.connect(MONGODB_URI);
        console.log('✔ Connected to MongoDB successfully.\n');

        console.log('🧹 Purging all lead and pipeline data collections...');

        const deletedLeads = await ScrapedLead.deleteMany({});
        console.log(`- Scraped Leads deleted: ${deletedLeads.deletedCount}`);

        const deletedRawPool = await RawLeadPool.deleteMany({});
        console.log(`- Storage Room Raw Leads & Duplicates deleted: ${deletedRawPool.deletedCount}`);

        const deletedAudits = await WebsiteAudit.deleteMany({});
        console.log(`- Website Audit Reports deleted: ${deletedAudits.deletedCount}`);

        const deletedScores = await LeadScore.deleteMany({});
        console.log(`- AI Lead Scores deleted: ${deletedScores.deletedCount}`);

        const deletedAiDrafts = await AiEmailDraft.deleteMany({});
        console.log(`- AI Email Drafts deleted: ${deletedAiDrafts.deletedCount}`);

        const deletedOutreachDrafts = await EmailOutreachDraft.deleteMany({});
        console.log(`- SMTP Outreach Drafts deleted: ${deletedOutreachDrafts.deletedCount}`);

        const deletedDeliveryLogs = await EmailDeliveryLog.deleteMany({});
        console.log(`- SMTP Delivery & Queue Logs deleted: ${deletedDeliveryLogs.deletedCount}`);

        const deletedJobs = await ScrapeJob.deleteMany({});
        console.log(`- Scraper Mission Logs deleted: ${deletedJobs.deletedCount}`);

        const deletedHistory = await OutreachHistory.deleteMany({});
        console.log(`- Outreach Delivery Logs deleted: ${deletedHistory.deletedCount}`);

        const deletedDeals = await Deal.deleteMany({});
        console.log(`- Sales Pipeline Deals deleted: ${deletedDeals.deletedCount}`);

        console.log('\n==================================================');
        console.log('✨ SUCCESS: All lead and pipeline data has been completely cleared!');
        console.log('🚀 Your CRM database is now 100% clean and ready to test from scratch.');
        console.log('==================================================\n');

    } catch (error) {
        console.error('❌ Database Purge Error:', error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
}

clearAllLeadsData();

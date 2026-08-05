const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const ScrapeJob = require('../models/ScrapeJob');
const ScrapedLead = require('../models/ScrapedLead');
const RawLeadPool = require('../models/RawLeadPool');

const clearData = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB...');

        const leadCount = await ScrapedLead.countDocuments();
        const rawCount = await RawLeadPool.countDocuments();
        const jobCount = await ScrapeJob.countDocuments();

        console.log(`Deleting ${leadCount} leads, ${rawCount} raw pool leads, and ${jobCount} jobs...`);

        await ScrapedLead.deleteMany({});
        await RawLeadPool.deleteMany({});
        await ScrapeJob.deleteMany({});

        console.log('Database cleared successfully (Users and API Keys preserved).');
        process.exit(0);
    } catch (err) {
        console.error('Error clearing database:', err.message);
        process.exit(1);
    }
};

clearData();

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');

const ScrapedLead = require('../models/ScrapedLead');
const RawLeadPool = require('../models/RawLeadPool');
const ScrapeJob = require('../models/ScrapeJob');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://hosannaking2019_db_user:XokU3rl9fODMWmIk@cluster0.h0pl91a.mongodb.net/?appName=Cluster0';

const categories = ['Dental Clinics', 'Hair Salons', 'Real Estate Brokers', 'Lawyers', 'IT Services'];
const cities = ['Pune', 'Mumbai', 'Bangalore', 'Delhi', 'Hyderabad'];

async function seedFivePipelines() {
    try {
        console.log('⚡ Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('✔ Connected to MongoDB.');

        console.log('🧹 Purging existing leads & jobs for clean seeding...');
        await ScrapedLead.deleteMany({});
        await RawLeadPool.deleteMany({});
        await ScrapeJob.deleteMany({});

        const pipelineIds = [
            'PIPE_20260806_001',
            'PIPE_20260806_002',
            'PIPE_20260806_003',
            'PIPE_20260806_004',
            'PIPE_20260806_005'
        ];

        for (let i = 0; i < pipelineIds.length; i++) {
            const pId = pipelineIds[i];
            const cat = categories[i];
            const city = cities[i];

            await ScrapeJob.create({
                jobId: pId,
                name: `GMaps - ${cat} in ${city}`,
                type: 'GoogleMaps',
                status: 'done',
                resultCount: 30
            });

            const scrapedDocs = [];
            for (let j = 1; j <= 25; j++) {
                const isEmailFound = j <= 12;
                scrapedDocs.push({
                    source: 'GoogleMaps',
                    jobId: pId,
                    searchKeyword: cat,
                    category: cat,
                    categoryName: cat,
                    city: city,
                    location: city,
                    businessName: `${cat} ${j} (${city})`,
                    phone: `+91 98${j.toString().padStart(8, '0')}`,
                    website: `https://www.${cat.toLowerCase().replace(/\s+/g, '')}${j}.com`,
                    hasWebsite: true,
                    email: isEmailFound ? `contact@${cat.toLowerCase().replace(/\s+/g, '')}${j}.com` : null,
                    address: `Building #${j}, Main Road, ${city}`,
                    rating: (4 + (j % 10) / 10).toFixed(1),
                    reviewsCount: 10 + j * 5,
                    dedupeKey: `${city.toLowerCase()}_98${j.toString().padStart(8, '0')}_4_10_${cat.toLowerCase().replace(/\s+/g, '')}${j}.com`,
                    status: isEmailFound ? 'PROCESSED' : 'NO_EMAIL_LEAD',
                    auditStatus: 'Completed',
                    scoringStatus: 'Scored',
                    isImported: true
                });
            }

            await ScrapedLead.insertMany(scrapedDocs);

            // Add 5 raw pool duplicates per pipeline
            const rawDocs = [];
            for (let k = 1; k <= 5; k++) {
                rawDocs.push({
                    jobId: pId,
                    source: 'GoogleMaps',
                    businessName: `Duplicate ${cat} ${k}`,
                    city: city,
                    status: 'duplicate',
                    dedupeKey: `duplicate_${city.toLowerCase()}_${k}`
                });
            }
            await RawLeadPool.insertMany(rawDocs);

            console.log(`✅ Pipeline ${pId} (${cat} in ${city}): Seeded 25 ScrapedLeads + 5 Duplicates.`);
        }

        console.log('\n✨ Seeding completed successfully! 5 Pipelines created with 30 leads each.');
        process.exit(0);
    } catch (err) {
        console.error('❌ Seeding error:', err);
        process.exit(1);
    }
}

seedFivePipelines();

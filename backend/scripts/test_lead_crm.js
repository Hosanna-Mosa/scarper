const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const ScrapedLead = require('../models/ScrapedLead');
const leadController = require('../controllers/lead/leadController');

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

        // 1. Create a clean test lead
        console.log('\n🔄 Creating test lead...');
        const testLead = await ScrapedLead.create({
            source: 'GoogleMaps',
            jobId: 'test-crm-job',
            businessName: 'CRM Gym & Fitness Center',
            phone: '9999988888',
            email: 'info@crmgym.example.com',
            website: 'http://crmgym.example.com',
            hasWebsite: true,
            address: '456 Fitness Rd, Bangalore',
            city: 'Bangalore',
            category: 'Gym',
            rating: '4.5',
            reviewsCount: 88,
            status: 'NEW',
            tags: ['Gym', 'Needs Website']
        });
        console.log(`✅ Test Lead Created: ${testLead.businessName} (ID: ${testLead._id})`);

        // Mock req/res objects
        const mockReq = (query = {}, body = {}, params = {}) => ({
            query,
            body,
            params,
            user: { _id: new mongoose.Types.ObjectId(), role: 'admin', email: 'admin@triozen.tech' }
        });

        const mockRes = () => {
            const res = {};
            res.status = (code) => {
                res.statusCode = code;
                return res;
            };
            res.json = (data) => {
                res.jsonData = data;
                return res;
            };
            return res;
        };

        // 2. Test getLeads List (Pagination + Filtering)
        console.log('\n🔄 Testing lead list retrieval (GET /api/leads)...');
        const reqList = mockReq({ page: '1', limit: '5', category: 'Gym' });
        const resList = mockRes();
        await leadController.getLeads(reqList, resList);
        console.log(`✅ Leads count returned: ${resList.jsonData.data.length}`);
        console.log(`✅ Pagination details:`, resList.jsonData.pagination);

        // 3. Test updateLead details
        console.log('\n🔄 Testing lead details edit (PUT /api/leads/:id)...');
        const reqEdit = mockReq({}, { phone: '9999999999', website: 'https://newcrmgym.com' }, { id: testLead._id });
        const resEdit = mockRes();
        await leadController.updateLead(reqEdit, resEdit);
        console.log(`✅ Update Result (New Phone):`, resEdit.jsonData.data.phone);
        console.log(`✅ Update Result (New Website):`, resEdit.jsonData.data.website);

        // 4. Test status update
        console.log('\n🔄 Testing status transition (PATCH /api/leads/:id/status)...');
        const reqStatus = mockReq({}, { status: 'INTERESTED' }, { id: testLead._id });
        const resStatus = mockRes();
        await leadController.updateLeadStatus(reqStatus, resStatus);
        console.log(`✅ New Status:`, resStatus.jsonData.data.status);

        // 5. Test tags update
        console.log('\n🔄 Testing tags update (PATCH /api/leads/:id/tags)...');
        const reqTags = mockReq({}, { tags: ['Gym', 'VIP', 'High Priority'] }, { id: testLead._id });
        const resTags = mockRes();
        await leadController.updateLeadTags(reqTags, resTags);
        console.log(`✅ New Tags list:`, resTags.jsonData.data.tags);

        // 6. Test notes logging
        console.log('\n🔄 Testing notes addition (POST /api/leads/:id/notes)...');
        const reqNotes = mockReq({}, { message: 'Called prospect, requested callback on Monday.' }, { id: testLead._id });
        const resNotes = mockRes();
        await leadController.addLeadNote(reqNotes, resNotes);
        console.log(`✅ Added Note:`, resNotes.jsonData.data);

        // 7. Test dashboard aggregation metrics
        console.log('\n🔄 Testing Dashboard Metrics (GET /api/dashboard)...');
        const reqDash = mockReq();
        const resDash = mockRes();
        await leadController.getDashboardStats(reqDash, resDash);
        console.log('✅ Dashboard Metrics Response:', resDash.jsonData.data.metrics);
        console.log('✅ Status Breakdown:', resDash.jsonData.data.statusBreakdown);
        console.log('✅ Source Breakdown:', resDash.jsonData.data.sourceBreakdown);

        // 8. Clean up test lead
        console.log('\n🔄 Cleaning up test lead...');
        await ScrapedLead.findByIdAndDelete(testLead._id);
        console.log('✅ Clean up complete.');

        console.log('\n🎉 CRM Lead Management Phase 1 validation successful!');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Validation failed:', error.message);
        process.exit(1);
    }
};

runTest();

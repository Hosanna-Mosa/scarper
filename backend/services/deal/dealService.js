const Pipeline = require('../../models/Pipeline');
const Deal = require('../../models/Deal');
const Task = require('../../models/Task');
const Meeting = require('../../models/Meeting');
const DealActivity = require('../../models/DealActivity');
const ScrapedLead = require('../../models/ScrapedLead');
const opportunityEngine = require('./opportunityEngine');
const n8nEventPublisher = require('../n8n/n8nEventPublisher');

class DealService {
    /**
     * Ensure default sales pipeline exists
     */
    async ensureDefaultPipeline() {
        let pipeline = await Pipeline.findOne({ isDefault: true });
        if (!pipeline) {
            pipeline = await Pipeline.create({
                name: 'Standard Sales Pipeline',
                isDefault: true,
                stages: [
                    { name: 'New Lead', order: 1, probability: 10 },
                    { name: 'Contacted', order: 2, probability: 25 },
                    { name: 'Qualified', order: 3, probability: 40 },
                    { name: 'Meeting Scheduled', order: 4, probability: 60 },
                    { name: 'Proposal Sent', order: 5, probability: 75 },
                    { name: 'Negotiation', order: 6, probability: 90 },
                    { name: 'Won', order: 7, probability: 100 },
                    { name: 'Lost', order: 8, probability: 0 }
                ]
            });
        }
        return pipeline;
    }

    /**
     * Create New Deal
     */
    async createDeal(data) {
        const pipeline = await this.ensureDefaultPipeline();
        const pipelineId = data.pipelineId || pipeline._id;

        const lead = data.leadId ? await ScrapedLead.findById(data.leadId) : null;
        const evaluation = opportunityEngine.evaluateOpportunity(data.value || 0, lead, data.stageName || 'New Lead');

        const deal = await Deal.create({
            dealName: data.dealName,
            leadId: data.leadId || null,
            company: data.company || lead?.businessName || 'Target Client',
            contactName: data.contactName || 'Lead Contact',
            contactEmail: data.contactEmail || lead?.email || 'contact@client.com',
            value: data.value || 0,
            currency: data.currency || 'INR',
            probability: data.probability || 50,
            expectedCloseDate: data.expectedCloseDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            owner: data.owner || 'Sales Team',
            pipelineId,
            stageName: data.stageName || 'New Lead',
            status: data.status || 'OPEN',
            tags: data.tags || [],
            notes: data.notes || '',
            aiOpportunityScore: evaluation.aiOpportunityScore,
            aiNextBestAction: evaluation.aiNextBestAction
        });

        await DealActivity.create({
            dealId: deal._id,
            type: 'CREATED',
            description: `Deal "${deal.dealName}" created with value ₹${deal.value.toLocaleString()}`
        });

        n8nEventPublisher.publish('deal.created', { dealId: deal._id, dealName: deal.dealName, value: deal.value });

        return deal;
    }

    /**
     * Move Deal Stage
     */
    async updateDealStage(dealId, newStageName) {
        const deal = await Deal.findById(dealId);
        if (!deal) throw new Error('Deal not found');

        const oldStage = deal.stageName;
        deal.stageName = newStageName;

        if (newStageName === 'Won') {
            deal.status = 'WON';
            deal.probability = 100;
        } else if (newStageName === 'Lost') {
            deal.status = 'LOST';
            deal.probability = 0;
        } else {
            deal.status = 'OPEN';
        }

        const lead = deal.leadId ? await ScrapedLead.findById(deal.leadId) : null;
        const evaluation = opportunityEngine.evaluateOpportunity(deal.value, lead, newStageName);
        deal.aiOpportunityScore = evaluation.aiOpportunityScore;
        deal.aiNextBestAction = evaluation.aiNextBestAction;

        await deal.save();

        await DealActivity.create({
            dealId: deal._id,
            type: 'STAGE_CHANGE',
            description: `Moved stage from "${oldStage}" to "${newStageName}"`
        });

        n8nEventPublisher.publish('deal.stage.changed', { dealId: deal._id, oldStage, newStage: newStageName });
        if (newStageName === 'Won') n8nEventPublisher.publish('deal.won', { dealId: deal._id, value: deal.value });
        if (newStageName === 'Lost') n8nEventPublisher.publish('deal.lost', { dealId: deal._id, value: deal.value });

        return deal;
    }

    /**
     * Compute Revenue Forecasting & Deal Analytics
     */
    async getAnalytics() {
        const deals = await Deal.find().lean();
        const tasks = await Task.find().lean();
        const meetings = await Meeting.find().lean();

        const totalDeals = deals.length;
        const openDeals = deals.filter(d => d.status === 'OPEN').length;
        const wonDeals = deals.filter(d => d.status === 'WON').length;
        const lostDeals = deals.filter(d => d.status === 'LOST').length;

        const pipelineValue = deals.filter(d => d.status === 'OPEN').reduce((acc, d) => acc + d.value, 0);
        const forecastValue = deals.filter(d => d.status === 'OPEN').reduce((acc, d) => acc + (d.value * (d.probability / 100)), 0);
        const wonRevenue = deals.filter(d => d.status === 'WON').reduce((acc, d) => acc + d.value, 0);
        const lostRevenue = deals.filter(d => d.status === 'LOST').reduce((acc, d) => acc + d.value, 0);

        const winRate = totalDeals > 0 ? Math.round((wonDeals / totalDeals) * 100) : 0;
        const avgDealSize = totalDeals > 0 ? Math.round((pipelineValue + wonRevenue) / totalDeals) : 0;

        return {
            totalDeals,
            openDeals,
            wonDeals,
            lostDeals,
            pipelineValue,
            forecastValue: Math.round(forecastValue),
            wonRevenue,
            lostRevenue,
            winRate,
            avgDealSize,
            totalTasks: tasks.length,
            pendingTasks: tasks.filter(t => t.status === 'PENDING').length,
            totalMeetings: meetings.length,
            scheduledMeetings: meetings.filter(m => m.status === 'SCHEDULED').length
        };
    }
}

module.exports = new DealService();

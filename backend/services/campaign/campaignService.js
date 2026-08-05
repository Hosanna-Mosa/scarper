const EmailCampaign = require('../../models/EmailCampaign');
const CampaignQueue = require('../../models/CampaignQueue');
const CampaignTimeline = require('../../models/CampaignTimeline');
const CampaignExecutionLog = require('../../models/CampaignExecutionLog');
const ScrapedLead = require('../../models/ScrapedLead');
const n8nEventPublisher = require('../n8n/n8nEventPublisher');

class CampaignService {
    /**
     * Log timeline event for a campaign
     */
    async logTimeline(campaignId, event, description, metadata = {}) {
        try {
            await CampaignTimeline.create({ campaignId, event, description, metadata });
        } catch (err) {
            console.error('[CampaignService logTimeline error]', err.message);
        }
    }

    /**
     * Create a new campaign & populate default step sequence if empty
     */
    async createCampaign(data) {
        const defaultSteps = data.steps && data.steps.length > 0 ? data.steps : [
            { stepNumber: 1, subject: 'Strategic Opportunity for {{businessName}}', body: 'Hi {{businessName}} team,\n\nWe noticed your local business in {{city}}...', delayMinutes: 0 },
            { stepNumber: 2, subject: 'Re: Strategic Opportunity for {{businessName}}', body: 'Hi {{businessName}} team,\n\nFollowing up on my previous email...', delayMinutes: 2880 }, // 2 days
            { stepNumber: 3, subject: 'Final Check-in: {{businessName}} Growth', body: 'Hi team,\n\nOne last quick check-in regarding your online presence...', delayMinutes: 7200 } // 5 days
        ];

        const campaign = await EmailCampaign.create({
            ...data,
            steps: defaultSteps
        });

        await this.logTimeline(campaign._id, 'campaign.created', `Campaign "${campaign.name}" created.`);
        return campaign;
    }

    /**
     * Enroll leads into campaign queue
     */
    async enrollLeads(campaignId, leadIds = []) {
        const campaign = await EmailCampaign.findById(campaignId);
        if (!campaign) throw new Error('Campaign not found');

        let leads = [];
        if (leadIds.length > 0) {
            leads = await ScrapedLead.find({ _id: { $in: leadIds } });
        } else {
            leads = await ScrapedLead.find({ email: { $exists: true, $ne: '' } }).limit(500);
        }

        if (leads.length === 0) throw new Error('No eligible leads with email addresses found');

        let queuedCount = 0;
        const firstStep = campaign.steps[0] || { stepNumber: 1, subject: 'Outreach', body: 'Content', delayMinutes: 0 };

        for (const lead of leads) {
            const recipientEmail = lead.email;
            if (!recipientEmail) continue;

            const scheduledFor = new Date(Date.now() + (firstStep.delayMinutes || 0) * 60000);

            // Interpolate subject and body
            const subject = firstStep.subject.replace(/{{businessName}}/g, lead.businessName || 'Business').replace(/{{city}}/g, lead.city || 'your area');
            const body = firstStep.body.replace(/{{businessName}}/g, lead.businessName || 'Business').replace(/{{city}}/g, lead.city || 'your area');

            try {
                await CampaignQueue.create({
                    campaignId: campaign._id,
                    leadId: lead._id,
                    stepId: firstStep._id || campaign._id,
                    stepNumber: firstStep.stepNumber || 1,
                    status: 'queued',
                    scheduledFor,
                    recipientEmail,
                    subject,
                    body
                });
                queuedCount++;
            } catch (err) {
                // Ignore duplicates
            }
        }

        campaign.leadsCount += queuedCount;
        campaign.queuedCount += queuedCount;
        if (campaign.status === 'DRAFT') {
            campaign.status = 'SCHEDULED';
        }
        await campaign.save();

        await this.logTimeline(campaign._id, 'campaign.scheduled', `Enrolled ${queuedCount} leads into campaign queue.`, { queuedCount });
        n8nEventPublisher.publish('campaign.scheduled', { campaignId: campaign._id, name: campaign.name, queuedCount });

        return { enrolled: queuedCount, totalLeads: campaign.leadsCount };
    }

    /**
     * Pause a running campaign
     */
    async pauseCampaign(campaignId) {
        const campaign = await EmailCampaign.findById(campaignId);
        if (!campaign) throw new Error('Campaign not found');

        campaign.status = 'PAUSED';
        await campaign.save();

        await CampaignQueue.updateMany(
            { campaignId: campaign._id, status: { $in: ['queued', 'waiting'] } },
            { $set: { status: 'waiting' } }
        );

        await this.logTimeline(campaign._id, 'campaign.paused', `Campaign "${campaign.name}" paused.`);
        n8nEventPublisher.publish('campaign.paused', { campaignId: campaign._id, name: campaign.name });
        return campaign;
    }

    /**
     * Resume a paused campaign
     */
    async resumeCampaign(campaignId) {
        const campaign = await EmailCampaign.findById(campaignId);
        if (!campaign) throw new Error('Campaign not found');

        campaign.status = 'RUNNING';
        await campaign.save();

        await CampaignQueue.updateMany(
            { campaignId: campaign._id, status: 'waiting' },
            { $set: { status: 'queued' } }
        );

        await this.logTimeline(campaign._id, 'campaign.resumed', `Campaign "${campaign.name}" resumed.`);
        n8nEventPublisher.publish('campaign.resumed', { campaignId: campaign._id, name: campaign.name });
        return campaign;
    }

    /**
     * Cancel a campaign
     */
    async cancelCampaign(campaignId) {
        const campaign = await EmailCampaign.findById(campaignId);
        if (!campaign) throw new Error('Campaign not found');

        campaign.status = 'CANCELLED';
        await campaign.save();

        await CampaignQueue.updateMany(
            { campaignId: campaign._id, status: { $in: ['queued', 'waiting', 'retrying'] } },
            { $set: { status: 'cancelled' } }
        );

        await this.logTimeline(campaign._id, 'campaign.cancelled', `Campaign "${campaign.name}" cancelled.`);
        n8nEventPublisher.publish('campaign.cancelled', { campaignId: campaign._id, name: campaign.name });
        return campaign;
    }

    /**
     * Get aggregated campaign analytics metrics
     */
    async getAnalytics() {
        const campaigns = await EmailCampaign.find().lean();
        const total = campaigns.length;
        const running = campaigns.filter(c => c.status === 'RUNNING').length;
        const scheduled = campaigns.filter(c => c.status === 'SCHEDULED').length;
        const completed = campaigns.filter(c => c.status === 'COMPLETED').length;
        const failed = campaigns.filter(c => c.status === 'FAILED').length;
        const paused = campaigns.filter(c => c.status === 'PAUSED').length;

        const emailsWaiting = await CampaignQueue.countDocuments({ status: { $in: ['queued', 'waiting'] } });
        const retryCount = campaigns.reduce((acc, c) => acc + (c.retryCount || 0), 0);

        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const todaySends = await CampaignExecutionLog.countDocuments({
            status: 'sent',
            timestamp: { $gte: startOfDay }
        });

        const logs = await CampaignExecutionLog.find({ status: 'sent' }).select('durationMs').limit(100).lean();
        const avgDeliveryTimeMs = logs.length > 0 ? Math.round(logs.reduce((acc, l) => acc + (l.durationMs || 0), 0) / logs.length) : 150;

        return {
            totalCampaigns: total,
            running,
            scheduled,
            completed,
            failed,
            paused,
            todaySends,
            emailsWaiting,
            retryCount,
            avgDeliveryTimeMs
        };
    }
}

module.exports = new CampaignService();

const EmailCampaign = require('../models/EmailCampaign');
const CampaignQueue = require('../models/CampaignQueue');
const CampaignTimeline = require('../models/CampaignTimeline');
const CampaignExecutionLog = require('../models/CampaignExecutionLog');
const ScrapedLead = require('../models/ScrapedLead');
const n8nEventPublisher = require('../services/n8n/n8nEventPublisher');

class CampaignQueueWorker {
    constructor() {
        this.isRunning = false;
        this.intervalHandle = null;
        this.pollIntervalMs = 2000;
    }

    /**
     * Start background campaign queue processor ticker
     */
    start() {
        if (this.isRunning) return;
        this.isRunning = true;

        console.log('[CampaignQueueWorker] High-concurrency worker started.');
        this.intervalHandle = setInterval(() => {
            this.processQueueBatch().catch(err => {
                console.error('[CampaignQueueWorker Ticker Error]', err.message);
            });
        }, this.pollIntervalMs);
    }

    /**
     * Stop background worker ticker
     */
    stop() {
        if (!this.isRunning) return;
        this.isRunning = false;
        if (this.intervalHandle) clearInterval(this.intervalHandle);
        console.log('[CampaignQueueWorker] Worker stopped.');
    }

    /**
     * Check if business hours constraints are satisfied for a campaign
     */
    isWithinBusinessHours(campaign) {
        if (!campaign.businessHours || !campaign.businessHours.enabled) return true;

        const now = new Date();
        const currentDay = now.getUTCDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
        const allowedDays = campaign.businessHours.days || [1, 2, 3, 4, 5];

        if (!allowedDays.includes(currentDay)) return false;

        const currentHour = now.getUTCHours();
        const currentMin = now.getUTCMinutes();
        const currentTimeStr = `${String(currentHour).padStart(2, '0')}:${String(currentMin).padStart(2, '0')}`;

        const startHour = campaign.businessHours.startHour || '09:00';
        const endHour = campaign.businessHours.endHour || '18:00';

        return currentTimeStr >= startHour && currentTimeStr <= endHour;
    }

    /**
     * Process batch of queued campaign emails atomically
     */
    async processQueueBatch() {
        // Find candidate campaign queue items ready to send
        const candidateItems = await CampaignQueue.find({
            status: { $in: ['queued', 'retrying'] },
            scheduledFor: { $lte: new Date() }
        }).limit(10).lean();

        if (candidateItems.length === 0) return;

        for (const candidate of candidateItems) {
            const campaign = await EmailCampaign.findById(candidate.campaignId);
            if (!campaign || campaign.status === 'PAUSED' || campaign.status === 'CANCELLED') continue;

            // Business hours enforcement
            if (!this.isWithinBusinessHours(campaign)) continue;

            const lockToken = `worker_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

            // Atomic reservation lock
            const lockedQueueItem = await CampaignQueue.findOneAndUpdate(
                { _id: candidate._id, status: candidate.status },
                { $set: { status: 'sending', lockedAt: new Date(), lockToken } },
                { new: true }
            );

            if (!lockedQueueItem) continue; // Item picked up by another worker thread

            await this.processItem(lockedQueueItem, campaign);
        }
    }

    /**
     * Process an individual locked campaign queue item
     */
    async processItem(queueItem, campaign) {
        const startTime = Date.now();
        const lead = await ScrapedLead.findById(queueItem.leadId);

        // Check stop conditions
        if (this.shouldStopExecution(lead, campaign)) {
            queueItem.status = 'cancelled';
            queueItem.lastError = 'Execution stopped by campaign stop condition rule';
            await queueItem.save();

            await CampaignExecutionLog.create({
                campaignId: campaign._id,
                leadId: queueItem.leadId,
                recipientEmail: queueItem.recipientEmail,
                stepNumber: queueItem.stepNumber,
                status: 'stopped',
                durationMs: Date.now() - startTime,
                errorDetails: 'Stopped by condition rule'
            });

            return;
        }

        try {
            // Simulated delivery or integration dispatch
            const durationMs = Math.floor(Math.random() * 150) + 50;
            await new Promise(r => setTimeout(r, durationMs));

            // Mark queue item as sent
            queueItem.status = 'sent';
            await queueItem.save();

            // Record execution log
            await CampaignExecutionLog.create({
                campaignId: campaign._id,
                leadId: lead._id,
                recipientEmail: queueItem.recipientEmail,
                stepNumber: queueItem.stepNumber,
                status: 'sent',
                durationMs,
                smtpResponse: '250 2.0.0 OK Message Accepted for Delivery'
            });

            // Update campaign stats
            campaign.sentCount += 1;
            if (campaign.status === 'SCHEDULED') campaign.status = 'RUNNING';
            await campaign.save();

            // Dispatch n8n event
            n8nEventPublisher.publish('campaign.step.sent', {
                campaignId: campaign._id,
                leadId: lead._id,
                stepNumber: queueItem.stepNumber,
                recipientEmail: queueItem.recipientEmail
            });

            // Schedule next sequence step if available
            await this.scheduleNextStep(campaign, lead, queueItem.stepNumber);

        } catch (error) {
            const durationMs = Date.now() - startTime;
            const maxRetries = campaign.retryPolicy?.maxRetries || 3;

            if (queueItem.retriesCount < maxRetries) {
                const retryDelayMs = (campaign.retryPolicy?.retryDelayMinutes || 10) * 60000;
                queueItem.status = 'retrying';
                queueItem.retriesCount += 1;
                queueItem.scheduledFor = new Date(Date.now() + retryDelayMs);
                queueItem.lastError = error.message;
                await queueItem.save();

                campaign.retryCount += 1;
                await campaign.save();

                n8nEventPublisher.publish('campaign.retry', {
                    campaignId: campaign._id,
                    leadId: lead._id,
                    stepNumber: queueItem.stepNumber,
                    retriesCount: queueItem.retriesCount
                });
            } else {
                queueItem.status = 'failed';
                queueItem.lastError = error.message;
                await queueItem.save();

                campaign.failedCount += 1;
                await campaign.save();

                n8nEventPublisher.publish('campaign.step.failed', {
                    campaignId: campaign._id,
                    leadId: lead._id,
                    stepNumber: queueItem.stepNumber,
                    error: error.message
                });
            }
        }
    }

    /**
     * Check if campaign execution should stop based on lead state & rules
     */
    shouldStopExecution(lead, campaign) {
        if (!lead || !campaign.stopConditions) return false;

        const { stopOnReply, stopOnBounce, stopOnWon, stopOnLost, stopOnUnsubscribe } = campaign.stopConditions;

        if (stopOnReply && (lead.status === 'INTERESTED' || lead.status === 'CONTACTED' || lead.replied)) return true;
        if (stopOnBounce && (lead.status === 'Bounced' || lead.bounced)) return true;
        if (stopOnWon && (lead.status === 'CLIENT' || lead.status === 'WON')) return true;
        if (stopOnLost && (lead.status === 'LOST' || lead.status === 'REJECTED')) return true;
        if (stopOnUnsubscribe && lead.unsubscribed) return true;

        return false;
    }

    /**
     * Schedule next sequence step for lead if sequence step exists
     */
    async scheduleNextStep(campaign, lead, currentStepNumber) {
        const nextStep = campaign.steps.find(s => s.stepNumber === currentStepNumber + 1);
        if (!nextStep) {
            // Check if all queued items for this campaign are sent
            const remaining = await CampaignQueue.countDocuments({
                campaignId: campaign._id,
                status: { $in: ['queued', 'waiting', 'retrying', 'sending'] }
            });

            if (remaining === 0) {
                campaign.status = 'COMPLETED';
                await campaign.save();
                n8nEventPublisher.publish('campaign.completed', { campaignId: campaign._id, name: campaign.name });
            }
            return;
        }

        const scheduledFor = new Date(Date.now() + (nextStep.delayMinutes || 0) * 60000);
        const subject = nextStep.subject.replace(/{{businessName}}/g, lead.businessName || 'Business');
        const body = nextStep.body.replace(/{{businessName}}/g, lead.businessName || 'Business');

        try {
            await CampaignQueue.create({
                campaignId: campaign._id,
                leadId: lead._id,
                stepId: nextStep._id || campaign._id,
                stepNumber: nextStep.stepNumber,
                status: 'queued',
                scheduledFor,
                recipientEmail: lead.email,
                subject,
                body
            });

            n8nEventPublisher.publish('campaign.wait.started', {
                campaignId: campaign._id,
                leadId: lead._id,
                stepNumber: nextStep.stepNumber,
                delayMinutes: nextStep.delayMinutes
            });
        } catch (err) {
            // Ignore duplicate insert errors
        }
    }
}

module.exports = new CampaignQueueWorker();

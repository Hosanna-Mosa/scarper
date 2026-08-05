const EventEmitter = require('events');
const WorkflowExecution = require('../../models/WorkflowExecution');
const WorkflowMapping = require('../../models/WorkflowMapping');
const n8nWebhookService = require('./n8nWebhookService');

class N8nEventPublisher extends EventEmitter {
    constructor() {
        super();
        this.initListeners();
    }

    initListeners() {
        const events = [
            'lead.created',
            'lead.updated',
            'lead.deleted',
            'website.audit.completed',
            'ai.score.generated',
            'ai.email.generated',
            'campaign.created',
            'campaign.sent',
            'campaign.failed',
            'email.discovery.started',
            'email.discovery.completed',
            'email.discovery.failed'
        ];

        events.forEach((eventName) => {
            this.on(eventName, async (rawPayload = {}) => {
                try {
                    const standardizedPayload = this.buildStandardizedPayload(eventName, rawPayload);

                    // Automate Email Discovery for newly created leads (non-blocking)
                    if (eventName === 'lead.created') {
                        setImmediate(() => {
                            const emailDiscoveryService = require('../email/emailDiscoveryService');
                            emailDiscoveryService.processNewScrapedLead(rawPayload).catch(err => {
                                console.error('[n8nEventPublisher Auto Discovery Trigger Error]', err.message);
                            });
                        });
                    }

                    // Dispatch to active webhook mappings
                    const mappings = await WorkflowMapping.find({ status: 'active' });
                    if (mappings.length > 0) {
                        for (const m of mappings) {
                            if (m.webhookUrl) {
                                await n8nWebhookService.sendWebhookEvent(m.webhookUrl, eventName, standardizedPayload);
                            }
                        }
                    } else {
                        // Fallback default dispatch to n8n webhook listener if no specific mappings
                        const defaultUrl = process.env.N8N_WEBHOOK_URL || 'http://localhost:5678/webhook/crm-events';
                        await n8nWebhookService.sendWebhookEvent(defaultUrl, eventName, standardizedPayload);
                    }

                    console.log(`[n8nEventPublisher] Successfully dispatched event "${eventName}" for lead: ${standardizedPayload.leadId}`);
                } catch (err) {
                    console.error(`[n8nEventPublisher] Error processing event ${eventName}:`, err.message);
                }
            });
        });
    }

    buildStandardizedPayload(eventName, input) {
        return {
            event: eventName,
            timestamp: new Date().toISOString(),
            leadId: input.leadId || input._id || input.id || 'N/A',
            businessName: input.businessName || input.name || input.title || 'N/A',
            category: input.category || input.niche || 'General',
            city: input.city || input.location || 'N/A',
            status: input.status || 'NEW',
            triggeredBy: input.triggeredBy || 'ADMIN',
            metadata: input.metadata || input.details || {}
        };
    }

    // Helper publish method
    publish(eventName, payload = {}) {
        if (!eventName) {
            console.warn('[n8nEventPublisher] Warning: publish called with empty eventName');
            return;
        }
        this.emit(eventName, payload);
    }
}

module.exports = new N8nEventPublisher();

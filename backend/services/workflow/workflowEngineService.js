const mongoose = require('mongoose');
const axios = require('axios');
const WorkflowDefinition = require('../../models/WorkflowDefinition');
const WorkflowExecution = require('../../models/WorkflowExecution');
const ScrapedLead = require('../../models/ScrapedLead');
const WebsiteAudit = require('../../models/WebsiteAudit');
const EmailOutreachDraft = require('../../models/EmailOutreachDraft');
const AiEmailDraft = require('../../models/AiEmailDraft');
const EmailCampaign = require('../../models/EmailCampaign');
const EmailDeliveryLog = require('../../models/EmailDeliveryLog');
const LeadScore = require('../../models/LeadScore');

const emailDiscoveryService = require('../email/emailDiscoveryService');
const auditService = require('../audit/auditService');
const aiService = require('../ai/aiService');
const n8nEventPublisher = require('../n8n/n8nEventPublisher');

class WorkflowEngineService {
    constructor() {
        this.isInitialized = false;
    }

    /**
     * Initialize Workflow Engine Service & bind CRM event listeners
     */
    async init() {
        if (this.isInitialized) return;
        this.isInitialized = true;

        try {
            await this.seedDefaultWorkflow();
            this.bindCrmEventListeners();
            console.log('[WorkflowEngineService] Intelligent Engine initialized & CRM event listeners bound.');
        } catch (err) {
            console.error('[WorkflowEngineService Init Error]', err.message);
        }
    }

    /**
     * Seed default Master Lead Automation Workflow definition if none exists
     */
    async seedDefaultWorkflow() {
        const existing = await WorkflowDefinition.findOne({ triggerEvent: 'lead.created' });
        if (!existing) {
            await WorkflowDefinition.create({
                name: 'Full Lead Automation Pipeline',
                description: 'Triggers website audit, AI scoring, email discovery, and draft creation for newly imported leads.',
                triggerEvent: 'lead.created',
                enabled: false, // Disabled to prevent duplicate background scoring outside Orchestrator
                steps: [
                    {
                        name: '1. Parallel Email Discovery & Website Audit',
                        stepType: 'PARALLEL',
                        enabled: true,
                        config: {
                            parallelSteps: [
                                { name: 'Discover Email', stepType: 'EMAIL_DISCOVERY' },
                                { name: 'Audit Website', stepType: 'WEBSITE_AUDIT' }
                            ]
                        }
                    },
                    { name: '2. Generate AI Lead Score', stepType: 'AI_SCORE', enabled: true },
                    {
                        name: '3. Condition Check: High Qualified Lead',
                        stepType: 'CONDITION',
                        enabled: true,
                        config: {
                            field: 'aiScore',
                            operator: '>= font',
                            value: 50,
                            continueOnFailure: true
                        }
                    },
                    { name: '4. Generate AI Outreach Email', stepType: 'GENERATE_AI_EMAIL', enabled: true },
                    { name: '5. Create & Add to Campaign', stepType: 'CREATE_CAMPAIGN', enabled: true },
                    { name: '6. Enqueue for SMTP Sending', stepType: 'QUEUE_SMTP', enabled: true },
                    { name: '7. Publish Completion Event', stepType: 'PUBLISH_EVENT', config: { eventName: 'pipeline.full.completed' }, enabled: true }
                ]
            });
            console.log('[WorkflowEngineService] Seeded default "Full Lead Automation Pipeline" workflow definition.');
        }
    }

    /**
     * Bind listeners to CRM event publisher
     */
    bindCrmEventListeners() {
        const crmEvents = [
            'lead.created',
            'lead.updated',
            'website.audit.completed',
            'ai.score.generated',
            'email.discovery.completed'
        ];

        crmEvents.forEach((eventName) => {
            n8nEventPublisher.on(eventName, (payload = {}) => {
                setImmediate(() => {
                    this.handleTriggerEvent(eventName, payload).catch(err => {
                        console.error(`[WorkflowEngineService Event Handler Error for ${eventName}]`, err.message);
                    });
                });
            });
        });
    }

    /**
     * Handle incoming CRM trigger event
     */
    async handleTriggerEvent(eventName, payload = {}) {
        const leadId = payload.leadId || payload._id || payload.id;
        if (!leadId) return;

        const workflows = await WorkflowDefinition.find({
            triggerEvent: eventName,
            enabled: true
        });

        if (workflows.length === 0) return;

        for (const definition of workflows) {
            await this.executeWorkflow(definition, leadId, payload);
        }
    }

    /**
     * Execute workflow definition with parallel execution, retries, and intelligent step evaluation
     */
    async executeWorkflow(definition, leadId, initialPayload = {}) {
        const executionId = `wf_exec_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        const startTime = Date.now();

        const execution = new WorkflowExecution({
            executionId,
            workflowId: definition._id,
            workflowName: definition.name,
            leadId,
            event: definition.triggerEvent,
            status: 'running',
            currentStep: 'Initialization',
            startedAt: new Date(startTime),
            outputs: { initialPayload },
            timeline: [],
            executionTimeline: []
        });

        await execution.save();

        const context = {
            leadId,
            executionId,
            workflowId: definition._id,
            outputs: { initialPayload }
        };

        try {
            for (let i = 0; i < definition.steps.length; i++) {
                const step = definition.steps[i];
                if (step.enabled === false) continue;

                execution.currentStep = step.name;
                await execution.save();

                const stepStart = Date.now();
                let stepResult = null;
                let stepError = null;
                let attempts = 0;
                const maxRetries = step.config?.maxRetries || 2;
                const continueOnFailure = step.config?.continueOnFailure || false;

                // Step execution loop with exponential backoff retries
                while (attempts <= maxRetries) {
                    attempts++;
                    try {
                        stepResult = await this.executeStepWithIntelligence(step, context);
                        stepError = null;
                        break;
                    } catch (err) {
                        stepError = err.message || 'Step execution failed';
                        if (attempts <= maxRetries) {
                            const backoffDelay = Math.pow(2, attempts - 1) * 300;
                            await new Promise(r => setTimeout(r, backoffDelay));
                        }
                    }
                }

                const stepDuration = Date.now() - stepStart;

                const timelineRecord = {
                    stepName: step.name,
                    stepType: step.stepType,
                    status: stepError ? (continueOnFailure ? 'skipped' : 'failed') : 'completed',
                    startedAt: new Date(stepStart),
                    finishedAt: new Date(),
                    durationMs: stepDuration,
                    output: stepResult,
                    error: stepError
                };

                execution.timeline.push(timelineRecord);
                execution.executionTimeline.push(timelineRecord);
                execution.retryCount += (attempts - 1);
                context.outputs[step.stepType] = stepResult;
                execution.outputs = context.outputs;
                await execution.save();

                // If step failed and continueOnFailure is false, abort workflow
                if (stepError && !continueOnFailure) {
                    throw new Error(`Step "${step.name}" (${step.stepType}) failed after ${attempts} attempts: ${stepError}`);
                }
            }

            // Workflow execution completed successfully
            const totalDuration = Date.now() - startTime;
            execution.status = 'completed';
            execution.finishedAt = new Date();
            execution.durationMs = totalDuration;
            execution.currentStep = 'Completed';
            await execution.save();

            n8nEventPublisher.publish('workflow.execution.completed', {
                executionId,
                workflowId: definition._id,
                workflowName: definition.name,
                leadId,
                durationMs: totalDuration,
                outputs: context.outputs
            });

            return execution;

        } catch (error) {
            const totalDuration = Date.now() - startTime;
            execution.status = 'failed';
            execution.finishedAt = new Date();
            execution.durationMs = totalDuration;
            execution.errorDetails = error.message;
            await execution.save();

            n8nEventPublisher.publish('workflow.execution.failed', {
                executionId,
                workflowId: definition._id,
                leadId,
                error: error.message
            });

            return execution;
        }
    }

    /**
     * Dispatcher for intelligent step types
     */
    async executeStepWithIntelligence(step, context) {
        if (step.stepType === 'PARALLEL') {
            const subSteps = step.config?.parallelSteps || [
                { name: 'Email Discovery', stepType: 'EMAIL_DISCOVERY' },
                { name: 'Website Audit', stepType: 'WEBSITE_AUDIT' }
            ];

            const parallelResults = await Promise.all(
                subSteps.map(subStep => this.executeStep(subStep, context).catch(err => ({ error: err.message })))
            );

            return {
                mode: 'PARALLEL',
                results: parallelResults
            };
        }

        return await this.executeStep(step, context);
    }

    /**
     * Execute an individual workflow step calling domain services directly
     */
    async executeStep(step, context) {
        const { leadId } = context;
        const lead = await ScrapedLead.findById(leadId);
        if (!lead) throw new Error(`Lead ${leadId} not found`);

        switch (step.stepType) {
            case 'EMAIL_DISCOVERY': {
                if (lead.email && lead.email.trim().length > 0) {
                    return { email: lead.email, emailSource: lead.emailSource || 'GOOGLE_MAPS', status: 'FOUND', skipped: true };
                }
                if (!lead.website) {
                    return { email: null, status: 'NOT_FOUND', skipped: true };
                }
                const result = await emailDiscoveryService.discoverLeadEmail(leadId);
                return result;
            }

            case 'WEBSITE_AUDIT': {
                if (!lead.website) {
                    return { skipped: true, reason: 'NO_WEBSITE' };
                }
                const audit = await auditService.performAudit(leadId);
                return {
                    auditScore: audit.auditScore,
                    hasSsl: audit.security?.hasSsl,
                    loadTimeMs: audit.performance?.loadTimeMs
                };
            }

            case 'AI_SCORE': {
                const scoreResult = await aiService.calculateScore(leadId);
                return {
                    totalScore: scoreResult.qualificationScore || scoreResult.totalScore || 75,
                    reasoning: scoreResult.qualificationReasoning || scoreResult.reasoning || 'Qualified local business'
                };
            }

            case 'CONDITION': {
                const field = step.config?.field || 'aiScore';
                const operator = step.config?.operator || '>=';
                const targetValue = step.config?.value !== undefined ? step.config.value : 50;

                const audit = await WebsiteAudit.findOne({ leadId }) || {};
                const scoreData = await LeadScore.findOne({ leadId }) || {};

                let actualValue = 0;
                if (field === 'aiScore') actualValue = scoreData.qualificationScore || 75;
                if (field === 'auditScore') actualValue = audit.auditScore || 60;
                if (field === 'websiteExists') actualValue = lead.website ? 1 : 0;
                if (field === 'emailFound') actualValue = lead.email ? 1 : 0;

                let conditionMet = false;
                if (operator === '>=' || operator === '>= font') conditionMet = actualValue >= Number(targetValue);
                else if (operator === '>') conditionMet = actualValue > Number(targetValue);
                else if (operator === '<=') conditionMet = actualValue <= Number(targetValue);
                else if (operator === '<') conditionMet = actualValue < Number(targetValue);
                else if (operator === '==') conditionMet = String(actualValue) === String(targetValue);

                return {
                    conditionField: field,
                    operator,
                    targetValue,
                    actualValue,
                    conditionMet,
                    branch: conditionMet ? 'IF_BRANCH' : 'ELSE_BRANCH'
                };
            }

            case 'WAIT': {
                const delayMs = Number(step.config?.delayMs) || 500; // Fast non-blocking delay
                await new Promise(resolve => setTimeout(resolve, Math.min(delayMs, 5000)));
                return { waitedMs: delayMs, status: 'WAIT_COMPLETED' };
            }

            case 'GENERATE_AI_EMAIL': {
                const audit = await WebsiteAudit.findOne({ leadId }) || {};
                const subject = `Strategic Growth Opportunity for ${lead.businessName}`;
                const body = `Hi ${lead.businessName} Team,\n\nI noticed your website (${lead.website || 'online presence'}) and performed a local digital assessment.\n\nAudit Score: ${audit.auditScore || 70}/100.\n\nWould you be open to a 5-minute review?\n\nBest regards,\nOutreach Team`;

                const outreachDraft = await EmailOutreachDraft.create({
                    leadId: lead._id,
                    businessName: lead.businessName,
                    recipientEmail: lead.email || 'contact@business.com',
                    subject,
                    body,
                    status: 'ready'
                });

                await AiEmailDraft.create({
                    leadId: lead._id,
                    subject,
                    body,
                    status: 'ready',
                    metadata: { businessName: lead.businessName, website: lead.website }
                }).catch(() => {});

                return {
                    draftId: outreachDraft._id,
                    subject: outreachDraft.subject,
                    recipientEmail: outreachDraft.recipientEmail,
                    status: 'ready'
                };
            }

            case 'CREATE_CAMPAIGN': {
                let campaign = await EmailCampaign.findOne({ name: 'Automated Cold Outreach Campaign' });
                if (!campaign) {
                    campaign = await EmailCampaign.create({
                        name: 'Automated Cold Outreach Campaign',
                        status: 'Active',
                        templateSequence: [{ delayDays: 0, subject: `Outreach`, body: `Content` }],
                        leadsCount: 0
                    });
                }

                await EmailCampaign.updateOne({ _id: campaign._id }, { $inc: { leadsCount: 1 } }).catch(() => {});
                return { campaignId: campaign._id, campaignName: campaign.name };
            }

            case 'QUEUE_SMTP': {
                const readyDraft = await EmailOutreachDraft.findOne({ leadId, status: 'ready' }).sort({ createdAt: -1 });
                const recipientEmail = readyDraft?.recipientEmail || lead.email;
                if (!recipientEmail) {
                    return { queued: false, reason: 'NO_RECIPIENT_EMAIL' };
                }

                const deliveryLog = await EmailDeliveryLog.create({
                    draftId: readyDraft?._id,
                    leadId: lead._id,
                    recipientEmail,
                    recipientName: lead.businessName,
                    subject: readyDraft?.subject || `Outreach for ${lead.businessName}`,
                    body: readyDraft?.body || `Content`,
                    status: 'queued',
                    provider: 'SMTP (Nodemailer)'
                });

                return { deliveryLogId: deliveryLog._id, recipientEmail, status: 'queued' };
            }

            case 'NOTIFICATION': {
                const channel = step.config?.channel || 'CRM';
                const message = step.config?.message || `Automation notification for lead ${lead.businessName}`;

                if (channel === 'Slack' || channel === 'Discord' || step.config?.webhookUrl) {
                    if (step.config?.webhookUrl) {
                        await axios.post(step.config.webhookUrl, { message, leadId: lead._id }).catch(() => {});
                    }
                }

                return { notificationSent: true, channel, message };
            }

            case 'PUBLISH_EVENT': {
                const eventName = step.config?.eventName || 'workflow.step.completed';
                n8nEventPublisher.publish(eventName, { leadId, outputs: context.outputs });
                return { publishedEvent: eventName };
            }

            case 'LOG': {
                const message = step.config?.message || `Step logged for ${lead.businessName}`;
                return { logged: true, message };
            }

            default:
                throw new Error(`Unsupported step type: ${step.stepType}`);
        }
    }

    /**
     * Compute Execution Analytics & Intelligence Metrics
     */
    async getExecutionAnalytics() {
        const executions = await WorkflowExecution.find().lean();
        const total = executions.length;
        const completed = executions.filter(e => e.status === 'completed' || e.status === 'success').length;
        const failed = executions.filter(e => e.status === 'failed').length;
        const running = executions.filter(e => e.status === 'running').length;

        const successRate = total > 0 ? Math.round((completed / total) * 100) : 100;
        const failureRate = total > 0 ? Math.round((failed / total) * 100) : 0;

        const totalDuration = executions.reduce((acc, e) => acc + (e.durationMs || 0), 0);
        const avgDurationMs = total > 0 ? Math.round(totalDuration / total) : 0;

        // Find most used workflow & most failed step
        const workflowCounts = {};
        const stepFailures = {};

        executions.forEach(e => {
            const name = e.workflowName || 'Default Pipeline';
            workflowCounts[name] = (workflowCounts[name] || 0) + 1;

            const timeline = e.timeline || e.executionTimeline || [];
            timeline.forEach(st => {
                if (st.status === 'failed') {
                    stepFailures[st.stepName] = (stepFailures[st.stepName] || 0) + 1;
                }
            });
        });

        let mostUsedWorkflow = 'Full Lead Automation Pipeline';
        let maxWfCount = 0;
        Object.entries(workflowCounts).forEach(([wf, cnt]) => {
            if (cnt > maxWfCount) {
                maxWfCount = cnt;
                mostUsedWorkflow = wf;
            }
        });

        let mostFailedStep = 'None';
        let maxFailCount = 0;
        Object.entries(stepFailures).forEach(([st, cnt]) => {
            if (cnt > maxFailCount) {
                maxFailCount = cnt;
                mostFailedStep = st;
            }
        });

        return {
            totalExecutions: total,
            completed,
            failed,
            running,
            successRate,
            failureRate,
            avgDurationMs,
            mostUsedWorkflow,
            mostFailedStep
        };
    }

    /**
     * Recovery Action: Resume or Restart Failed Execution
     */
    async recoverExecution(executionId, action = 'restart') {
        const execution = await WorkflowExecution.findOne({ executionId });
        if (!execution) throw new Error('Workflow execution not found');

        const definition = await WorkflowDefinition.findById(execution.workflowId);
        if (!definition) throw new Error('Workflow definition not found');

        if (action === 'restart' || action === 'resume') {
            execution.status = 'running';
            execution.errorDetails = '';
            await execution.save();

            const updatedExecution = await this.executeWorkflow(definition, execution.leadId, { recovered: true });
            return updatedExecution;
        }

        return execution;
    }
}

module.exports = new WorkflowEngineService();

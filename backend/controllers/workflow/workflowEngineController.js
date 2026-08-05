const WorkflowDefinition = require('../../models/WorkflowDefinition');
const WorkflowExecution = require('../../models/WorkflowExecution');
const workflowEngineService = require('../../services/workflow/workflowEngineService');

const workflowEngineController = {
    // GET /api/automation/workflows/definitions
    getDefinitions: async (req, res) => {
        try {
            const definitions = await WorkflowDefinition.find().sort({ createdAt: -1 });
            res.json({ success: true, data: definitions });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/automation/workflows/definitions (Create or Update)
    createDefinition: async (req, res) => {
        try {
            const { _id, id, name, description, triggerEvent, enabled = true, steps = [] } = req.body;
            if (!name || !triggerEvent) {
                return res.status(400).json({ success: false, message: 'Name and triggerEvent are required' });
            }

            const targetId = _id || id;
            if (targetId) {
                const existing = await WorkflowDefinition.findById(targetId);
                if (existing) {
                    existing.name = name;
                    existing.description = description;
                    existing.triggerEvent = triggerEvent;
                    existing.enabled = enabled;
                    existing.steps = steps;
                    await existing.save();
                    return res.json({ success: true, message: 'Workflow definition updated successfully', data: existing });
                }
            }

            const definition = await WorkflowDefinition.create({
                name,
                description,
                triggerEvent,
                enabled,
                steps
            });

            res.status(201).json({ success: true, data: definition });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // DELETE /api/automation/workflows/definitions/:id
    deleteDefinition: async (req, res) => {
        try {
            const { id } = req.params;
            const deleted = await WorkflowDefinition.findByIdAndDelete(id);
            if (!deleted) {
                return res.status(404).json({ success: false, message: 'Workflow definition not found' });
            }
            res.json({ success: true, message: 'Workflow definition deleted successfully' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/automation/workflows/executions
    getExecutions: async (req, res) => {
        try {
            const { page = 1, limit = 20, status } = req.query;
            const query = {};
            if (status) query.status = status;

            const total = await WorkflowExecution.countDocuments(query);
            const executions = await WorkflowExecution.find(query)
                .populate('leadId', 'businessName website email city category')
                .sort({ startedAt: -1 })
                .skip((Number(page) - 1) * Number(limit))
                .limit(Number(limit))
                .lean();

            res.json({
                success: true,
                data: executions,
                pagination: {
                    total,
                    page: Number(page),
                    pages: Math.ceil(total / Number(limit))
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/automation/workflows/analytics
    getAnalytics: async (req, res) => {
        try {
            const analytics = await workflowEngineService.getExecutionAnalytics();
            res.json({ success: true, data: analytics });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/automation/workflows/recover/:executionId
    recoverExecution: async (req, res) => {
        try {
            const { executionId } = req.params;
            const { action = 'restart' } = req.body;
            const execution = await workflowEngineService.recoverExecution(executionId, action);
            res.json({
                success: true,
                message: `Execution recovery (${action}) initiated successfully.`,
                data: execution
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/automation/workflows/run/:definitionId
    runWorkflowManually: async (req, res) => {
        try {
            const { definitionId } = req.params;
            const { leadId, payload = {} } = req.body;

            if (!leadId) {
                return res.status(400).json({ success: false, message: 'leadId is required to run workflow' });
            }

            const definition = await WorkflowDefinition.findById(definitionId);
            if (!definition) {
                return res.status(404).json({ success: false, message: 'Workflow definition not found' });
            }

            const execution = await workflowEngineService.executeWorkflow(definition, leadId, payload);

            res.json({
                success: true,
                message: `Workflow execution ${execution.status}`,
                data: execution
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/automation/workflows/autonomous-prospecting
    startAutonomousProspecting: async (req, res) => {
        try {
            const automationOrchestratorService = require('../../services/workflow/automationOrchestratorService');
            const { keyword, location, maxResults, campaignName, autoSend, minAiScore } = req.body;

            if (!keyword || !location) {
                return res.status(400).json({ success: false, message: 'Keyword and Location are required to start autonomous prospecting.' });
            }

            const result = await automationOrchestratorService.startAutomation({
                keyword,
                location,
                maxResults: Number(maxResults) || 50,
                campaignName: campaignName || `${keyword} Outreach`,
                autoSend: autoSend !== false,
                minAiScore: Number(minAiScore) || 50
            });

            res.json({ success: true, data: result });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/automation/workflows/autonomous-prospecting/status
    getAutonomousStatus: async (req, res) => {
        try {
            const automationOrchestratorService = require('../../services/workflow/automationOrchestratorService');
            const result = await automationOrchestratorService.getStatus();
            res.json({ success: true, data: result });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
};

module.exports = workflowEngineController;

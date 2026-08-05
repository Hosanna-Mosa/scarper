const aiService = require('../../services/ai/aiService');
const ScrapedLead = require('../../models/ScrapedLead');
const LeadScore = require('../../models/LeadScore');

const aiController = {
    scoreLead: async (req, res) => {
        try {
            const { id } = req.params;
            
            // Check if score already exists to avoid redundant heavy AI invocations
            const existingScore = await LeadScore.findOne({ leadId: id });
            if (existingScore && req.query.force !== 'true') {
                return res.json({
                    success: true,
                    message: 'AI lead scoring retrieved successfully',
                    data: existingScore
                });
            }

            const lead = await ScrapedLead.findById(id);
            if (!lead) return res.status(404).json({ success: false, message: 'Lead not found' });

            lead.scoringStatus = 'Pending';
            await lead.save();

            const savedScore = await aiService.calculateScore(id);

            try {
                const n8nEventPublisher = require('../../services/n8n/n8nEventPublisher');
                n8nEventPublisher.publish('ai.score.generated', { leadId: id, score: savedScore.overallScore });
            } catch (e) {}

            res.json({
                success: true,
                message: 'AI lead scoring completed successfully',
                data: savedScore
            });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    generateDraft: async (req, res) => {
        try {
            const { id } = req.params;
            const { customInstruction } = req.body;

            const lead = await ScrapedLead.findById(id);
            if (!lead) return res.status(404).json({ success: false, message: 'Lead not found' });

            const draft = await aiService.generatePersonalizedDraft(id, customInstruction);

            res.json({
                success: true,
                data: draft
            });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    }
};

module.exports = aiController;

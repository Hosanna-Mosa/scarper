const emailDiscoveryService = require('../../services/email/emailDiscoveryService');

const emailDiscoveryController = {
    // @desc    Run Email Discovery for a single lead
    // @route   POST /api/email-discovery/run/:leadId
    runSingle: async (req, res) => {
        try {
            const { leadId } = req.params;
            const result = await emailDiscoveryService.discoverLeadEmail(leadId);
            res.status(200).json({
                success: true,
                message: result.status === 'FOUND' ? 'Email discovered successfully' : 'Email discovery completed',
                data: result
            });
        } catch (error) {
            console.error('[EmailDiscoveryController runSingle Error]', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Email discovery failed'
            });
        }
    },

    // @desc    Run Batch Email Discovery for eligible leads
    // @route   POST /api/email-discovery/run-batch
    runBatch: async (req, res) => {
        try {
            const { leadIds = [], retryFailed = false, limit = 50 } = req.body;
            
            // Execute batch asynchronously
            const result = await emailDiscoveryService.discoverBatchEmails({ leadIds, retryFailed, limit });
            
            res.status(200).json({
                success: true,
                message: `Batch discovery completed for ${result.totalProcessed} leads`,
                data: result
            });
        } catch (error) {
            console.error('[EmailDiscoveryController runBatch Error]', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Batch email discovery failed'
            });
        }
    },

    // @desc    Get Email Discovery dashboard statistics & coverage breakdown
    // @route   GET /api/email-discovery/status
    getStatus: async (req, res) => {
        try {
            const metrics = await emailDiscoveryService.getMetrics();
            res.status(200).json({
                success: true,
                data: metrics
            });
        } catch (error) {
            console.error('[EmailDiscoveryController getStatus Error]', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to fetch status metrics'
            });
        }
    },

    // @desc    Get Email Discovery execution history & audit logs
    // @route   GET /api/email-discovery/history
    getHistory: async (req, res) => {
        try {
            const { page = 1, limit = 20, status } = req.query;
            const history = await emailDiscoveryService.getHistory({ page, limit, status });
            res.status(200).json({
                success: true,
                ...history
            });
        } catch (error) {
            console.error('[EmailDiscoveryController getHistory Error]', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to fetch discovery history'
            });
        }
    }
};

module.exports = emailDiscoveryController;

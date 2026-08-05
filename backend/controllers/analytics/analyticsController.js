const analyticsService = require('../../services/analytics/analyticsService');

const analyticsController = {
    // GET /api/analytics/dashboard
    getDashboard: async (req, res) => {
        try {
            const { timeframe = '30d' } = req.query;
            const analytics = await analyticsService.getDashboardAnalytics(timeframe);
            res.json({ success: true, data: analytics });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/analytics/leads
    getLeadAnalytics: async (req, res) => {
        try {
            const analytics = await analyticsService.getDashboardAnalytics();
            res.json({ success: true, data: { sources: analytics.leadSources, funnel: analytics.leadFunnel } });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/analytics/revenue
    getRevenueAnalytics: async (req, res) => {
        try {
            const analytics = await analyticsService.getDashboardAnalytics();
            res.json({ success: true, data: { kpis: analytics.kpis, trajectory: analytics.revenueTrajectory } });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/analytics/reports
    exportReport: async (req, res) => {
        try {
            const { format = 'csv' } = req.query;
            if (format === 'csv') {
                const csvData = await analyticsService.generateCsvReport();
                res.setHeader('Content-Type', 'text/csv');
                res.setHeader('Content-Disposition', 'attachment; filename="leadharvest_executive_report.csv"');
                return res.send(csvData);
            }

            const analytics = await analyticsService.getDashboardAnalytics();
            res.json({ success: true, data: analytics });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
};

module.exports = analyticsController;

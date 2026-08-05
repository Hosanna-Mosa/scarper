const ApiKey = require('../../models/ApiKey');

// Persistent in-memory global API error tracker
let globalScraperApiError = {
    hasError: false,
    service: null,
    errorMessage: null,
    updatedAt: null
};

const apiKeyController = {
    addKey: async (req, res) => {
        try {
            const { key, label, service = 'Apify' } = req.body;
            if (!key) return res.status(400).json({ success: false, message: 'Key is required' });

            const newKey = await ApiKey.create({ key, label, service, isExhausted: false });
            
            // Adding a new key automatically clears the error state
            globalScraperApiError = {
                hasError: false,
                service: null,
                errorMessage: null,
                updatedAt: new Date()
            };

            res.json({ success: true, data: newKey });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    getKeys: async (req, res) => {
        try {
            const keys = await ApiKey.find().sort({ createdAt: -1 });
            res.json({ success: true, data: keys });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    getActiveKey: async () => {
        // Find the oldest non-exhausted key
        const apiKey = await ApiKey.findOne({ isExhausted: false }).sort({ lastUsed: 1 });
        if (apiKey) {
            apiKey.lastUsed = new Date();
            await apiKey.save();
            return apiKey.key;
        }
        return process.env.APIFY_API_TOKEN; // Fallback to env
    },

    markExhausted: async (key) => {
        await ApiKey.findOneAndUpdate({ key }, { isExhausted: true });
        // Check if all keys are now exhausted
        const activeCount = await ApiKey.countDocuments({ isExhausted: false });
        if (activeCount === 0) {
            apiKeyController.setApiError('Scraper', 'API key limit is exceeded or exhausted. Please add a new API key in Settings.');
        }
    },

    // Get Scraper API Status (Database & Memory only - No External API Calls)
    getApiStatus: async (req, res) => {
        try {
            const exhaustedKeys = await ApiKey.find({ isExhausted: true });
            const totalKeys = await ApiKey.countDocuments();
            
            let hasError = globalScraperApiError.hasError;
            let errorMessage = globalScraperApiError.errorMessage;

            if (totalKeys > 0 && exhaustedKeys.length === totalKeys) {
                hasError = true;
                errorMessage = 'All registered Scraper API keys are limit exceeded or exhausted.';
            }

            res.json({
                success: true,
                data: {
                    hasError,
                    service: globalScraperApiError.service || 'Google Maps Scraper',
                    errorMessage: errorMessage || 'API key limit is exceeded',
                    updatedAt: globalScraperApiError.updatedAt
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // Perform live health check probe against Google Maps Scraper API
    checkHealth: async (req, res) => {
        try {
            const googlemapsService = require('../../services/scraper/googlemapsService');
            try {
                const probeResult = await googlemapsService.probe({ searchQueries: ['test'], locationQuery: 'San Francisco' });
                if (probeResult && (probeResult.status === 'error' || probeResult.error)) {
                    apiKeyController.setApiError('GoogleMaps', probeResult.error || 'Google Maps Scraper API key limit is exceeded.');
                }
            } catch (probeErr) {
                const errMsg = probeErr.response?.data?.error || probeErr.message || 'Google Maps API key limit is exceeded or scraper microservice unavailable';
                apiKeyController.setApiError('GoogleMaps', errMsg);
            }

            return apiKeyController.getApiStatus(req, res);
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // Helper to set error from other controllers when a scraper job fails
    setApiError: (service, message) => {
        globalScraperApiError = {
            hasError: true,
            service: service || 'GoogleMaps',
            errorMessage: message || 'API key limit is exceeded. Please update your API key in Settings.',
            updatedAt: new Date()
        };
    },

    // Trigger test error
    testTriggerError: (req, res) => {
        const { message = 'Google Maps API key is limit exceeded. Please update your API key in Settings.' } = req.body;
        apiKeyController.setApiError('GoogleMaps', message);
        res.json({ success: true, message: 'Scraper API error state triggered for testing.' });
    },

    // Clear Scraper API Error
    clearApiError: async (req, res) => {
        try {
            globalScraperApiError = {
                hasError: false,
                service: null,
                errorMessage: null,
                updatedAt: new Date()
            };
            // Reset exhausted state for keys
            await ApiKey.updateMany({}, { isExhausted: false });
            
            res.json({ success: true, message: 'Scraper API error alert cleared successfully.' });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    }
};

module.exports = apiKeyController;

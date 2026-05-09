const ApiKey = require('../models/ApiKey');

const apiKeyController = {
    addKey: async (req, res) => {
        try {
            const { key, label } = req.body;
            if (!key) return res.status(400).json({ success: false, message: 'Key is required' });

            const newKey = await ApiKey.create({ key, label, isExhausted: false });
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
    }
};

module.exports = apiKeyController;

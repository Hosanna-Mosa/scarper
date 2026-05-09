const axios = require('axios');
const apiKeyController = require('../controllers/apiKeyController');

const GOOGLEMAPS_API_URL = process.env.GOOGLEMAPS_API_URL || 'http://localhost:8002';
const BASE_URL = `${GOOGLEMAPS_API_URL}/api/googlemaps`;

const googlemapsService = {
    probe: async (data) => {
        const response = await axios.post(`${BASE_URL}/probe`, data);
        return response.data;
    },
    startScrape: async (data) => {
        let retryCount = 0;
        const maxRetries = 3;

        while (retryCount < maxRetries) {
            const currentKey = await apiKeyController.getActiveKey();
            
            try {
                const response = await axios.post(`${BASE_URL}/scrape`, {
                    ...data,
                    apify_token: currentKey
                });
                return response.data;
            } catch (error) {
                const errorMsg = error.response?.data?.error || error.message;
                
                // Catch Apify limit error
                if (errorMsg.includes('exceed your remaining usage') || errorMsg.includes('limit exceeded')) {
                    console.log(`[Rotation] Key exhausted. Trying next...`);
                    await apiKeyController.markExhausted(currentKey);
                    retryCount++;
                    continue;
                }
                throw error;
            }
        }
        throw new Error('LIMIT_EXCEEDED: All API keys have reached their limit. Please add a new Apify API key.');
    },
    getStatus: async (jobId) => {
        const response = await axios.get(`${BASE_URL}/status/${jobId}`);
        return response.data;
    },
    getResults: async (jobId) => {
        const response = await axios.get(`${BASE_URL}/results/${jobId}`);
        return response.data;
    },
    exportResults: async (jobId) => {
        const response = await axios.get(`${BASE_URL}/export/${jobId}`, {
            responseType: 'stream'
        });
        return response;
    }
};

module.exports = googlemapsService;

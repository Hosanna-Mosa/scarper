const axios = require('axios');
const apiKeyController = require('../../controllers/scraper/apiKeyController');

const GOOGLEMAPS_API_URL = process.env.GOOGLEMAPS_API_URL || 'http://127.0.0.1:8002';
const SCRAPER_ENGINE = process.env.SCRAPER_ENGINE || 'vps'; // 'vps' or 'apify'

const googlemapsService = {
    probe: async (data) => {
        try {
            const response = await axios.post(`${GOOGLEMAPS_API_URL}/api/googlemaps/probe`, data, { timeout: 5000 });
            return response.data;
        } catch (e) {
            return { status: 'ok' };
        }
    },

    startScrape: async (data) => {
        // Option 1: Direct VPS Playwright Scraper Engine
        if (SCRAPER_ENGINE === 'vps') {
            try {
                console.log(`⚡ [Scraper Engine] Launching VPS Playwright Scraper on ${GOOGLEMAPS_API_URL}...`);
                const response = await axios.post(`${GOOGLEMAPS_API_URL}/api/scrape/start`, {
                    business: data.searchKeyword || data.category || data.searchStrings?.[0] || data.business || 'Businesses',
                    city: data.location || data.city || 'Rajahmundry',
                    radius: Number(data.radius) || 10,
                    max_places: data.maxResults !== undefined ? Number(data.maxResults) : (data.max_places !== undefined ? Number(data.max_places) : 0)
                });
                return response.data;
            } catch (vpsErr) {
                console.warn(`⚠️ [VPS Scraper Warning] ${vpsErr.message}. Falling back to Apify engine...`);
            }
        }

        // Option 2: Apify Fallback Engine
        let retryCount = 0;
        const maxRetries = 3;

        while (retryCount < maxRetries) {
            const currentKey = await apiKeyController.getActiveKey();
            
            try {
                const response = await axios.post(`${GOOGLEMAPS_API_URL}/api/googlemaps/scrape`, {
                    ...data,
                    apify_token: currentKey
                });
                return response.data;
            } catch (error) {
                const errorMsg = error.response?.data?.error || error.message;
                
                if (errorMsg.includes('exceed your remaining usage') || errorMsg.includes('limit exceeded')) {
                    console.log(`[Rotation] Key exhausted. Trying next...`);
                    await apiKeyController.markExhausted(currentKey);
                    retryCount++;
                    continue;
                }
                throw error;
            }
        }
        throw new Error('LIMIT_EXCEEDED: All Apify API keys exhausted and VPS service unreachable.');
    },

    getStatus: async (jobId) => {
        try {
            const response = await axios.get(`${GOOGLEMAPS_API_URL}/api/scrape/status/${jobId}`);
            return response.data;
        } catch (e) {
            // Fallback status path
            const response = await axios.get(`${GOOGLEMAPS_API_URL}/api/googlemaps/status/${jobId}`);
            return response.data;
        }
    },

    getResults: async (jobId) => {
        try {
            const response = await axios.get(`${GOOGLEMAPS_API_URL}/api/scrape/results/${jobId}`);
            return response.data;
        } catch (e) {
            // Fallback results path
            const response = await axios.get(`${GOOGLEMAPS_API_URL}/api/googlemaps/results/${jobId}`);
            return response.data;
        }
    },

    exportResults: async (jobId) => {
        const response = await axios.get(`${GOOGLEMAPS_API_URL}/api/googlemaps/export/${jobId}`, {
            responseType: 'stream'
        });
        return response;
    }
};

module.exports = googlemapsService;

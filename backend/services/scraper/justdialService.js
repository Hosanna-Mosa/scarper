const axios = require('axios');

const JUSTDIAL_API_URL = process.env.JUSTDIAL_API_URL || 'http://localhost:8001';
const BASE_URL = `${JUSTDIAL_API_URL}/api/justdial`;

const justdialService = {
    startScrape: async (data) => {
        const response = await axios.post(`${BASE_URL}/scrape`, data);
        return response.data;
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

module.exports = justdialService;

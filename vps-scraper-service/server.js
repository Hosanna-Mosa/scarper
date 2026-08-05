require('dotenv').config();
const express = require('express');
const cors = require('cors');
const scraperController = require('./controllers/scraperController');

const app = express();
const PORT = process.env.PORT || 8002;
const HOST = process.env.HOST || '0.0.0.0';

app.use(cors());
app.use(express.json());

// Health Check
app.get('/health', scraperController.healthCheck);
app.get('/api/health', scraperController.healthCheck);

// Primary Scraper API Endpoints
app.post('/api/googlemaps', scraperController.startScrape);
app.post('/api/scrape/start', scraperController.startScrape);

// Real-time Status Polling (2-3s interval)
app.get('/api/scrape/status/:jobId', scraperController.getStatus);
app.get('/api/scraper/status/:jobId', scraperController.getStatus);

// Results Fetching
app.get('/api/scrape/results/:jobId', scraperController.getResults);
app.get('/api/scraper/results/:jobId', scraperController.getResults);

// Stop Scrape Job
app.post('/api/scrape/stop/:jobId', scraperController.stopJob);
app.post('/api/googlemaps/stop/:jobId', scraperController.stopJob);

// Error Handler
app.use((err, req, res, next) => {
  console.error('[VPS Scraper Server Error]', err.stack);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

app.listen(PORT, HOST, () => {
  console.log(`\n==================================================`);
  console.log(`🚀 [VPS Scraper Microservice] Server Initialized!`);
  console.log(`📶 Mode: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔌 Listening on: http://${HOST}:${PORT}`);
  console.log(`==================================================\n`);
});

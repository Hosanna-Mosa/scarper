const playwrightScraperService = require('../services/playwrightScraperService');

const scraperController = {
  healthCheck: (req, res) => {
    res.json({
      status: 'healthy',
      service: 'VPS Node.js Playwright Google Maps Scraper',
      timestamp: new Date().toISOString()
    });
  },

  startScrape: async (req, res) => {
    try {
      const { business, city, radius, max_places } = req.body;
      if (!business || !city) {
        return res.status(400).json({
          success: false,
          message: 'Both "business" and "city" parameters are required.'
        });
      }

      const result = await playwrightScraperService.startJob({
        business: business.trim(),
        city: city.trim(),
        radius: Number(radius) || 10,
        max_places: (max_places === 0 || max_places === '0' || max_places === 'all' || !max_places) ? 0 : Number(max_places)
      });

      res.json(result);
    } catch (err) {
      console.error('[scraperController.startScrape Error]', err.message);
      res.status(500).json({
        success: false,
        message: err.message || 'Failed to start VPS Playwright scrape job.'
      });
    }
  },

  getStatus: async (req, res) => {
    try {
      const jobId = req.params.jobId;
      const statusData = playwrightScraperService.getJobStatus(jobId);

      if (!statusData) {
        return res.json({
          success: true,
          jobId,
          status: 'completed',
          processedCount: 0,
          percentComplete: 100,
          data: []
        });
      }

      res.json({
        success: true,
        ...statusData
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: err.message
      });
    }
  },

  getResults: async (req, res) => {
    try {
      const jobId = req.params.jobId;
      const resultsData = playwrightScraperService.getJobResults(jobId);

      if (!resultsData) {
        return res.status(404).json({
          success: false,
          message: `Job ID "${jobId}" not found.`
        });
      }

      res.json({
        success: true,
        job_id: resultsData.job_id,
        status: resultsData.status,
        count: resultsData.count,
        data: resultsData.data
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: err.message
      });
    }
  }
};

module.exports = scraperController;

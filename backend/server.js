require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');
const testRoutes = require('./routes/dashboard/testRoutes');
const authRoutes = require('./routes/auth/authRoutes');
const projectRoutes = require('./routes/lead/projectRoutes');
const envRoutes = require('./routes/lead/envRoutes');
const justdialRoutes = require('./routes/scraper/justdialRoutes');
const googlemapsRoutes = require('./routes/scraper/googlemapsRoutes');
const scraperRoutes = require('./routes/scraper/scraperRoutes');
const importRoutes = require('./routes/scraper/importRoutes');
const apiKeyRoutes = require('./routes/scraper/apiKeyRoutes');
const leadRoutes = require('./routes/lead/leadRoutes');
const dashboardRoutes = require('./routes/dashboard/dashboardRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const aiEmailRoutes = require('./routes/ai/aiEmailRoutes');
const emailOutreachRoutes = require('./routes/email/emailOutreachRoutes');
const smtpSendRoutes = require('./routes/email/smtpSendRoutes');
const emailAutomationRoutes = require('./routes/email/emailAutomationRoutes');
const n8nIntegrationRoutes = require('./routes/email/n8nIntegrationRoutes');
const emailDiscoveryRoutes = require('./routes/email/emailDiscoveryRoutes');
const workflowEngineRoutes = require('./routes/workflow/workflowEngineRoutes');
const campaignRoutes = require('./routes/campaign/campaignRoutes');
const inboxRoutes = require('./routes/inbox/inboxRoutes');
const dealRoutes = require('./routes/deal/dealRoutes');
const analyticsRoutes = require('./routes/analytics/analyticsRoutes');

const workflowEngineService = require('./services/workflow/workflowEngineService');
const campaignQueueWorker = require('./workers/campaignQueueWorker');
const emailSyncWorker = require('./workers/emailSyncWorker');

// Initialize Express
const app = express();

// Connect to MongoDB
connectDB().then(() => {
  workflowEngineService.init();
  campaignQueueWorker.start();
  emailSyncWorker.start();
});

// Middleware
// CORS Configuration
const envOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : [];
const allowedOrigins = [
  'https://env.triozen.tech',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...envOrigins
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Not allowed by CORS: ${origin}`));
    }
  },
  credentials: true
}));
app.use(express.json());

// Request Logging Middleware
app.use(morgan('dev'));
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Main Routes
app.use('/api/test', testRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/envs', envRoutes);
app.use('/api/justdial', justdialRoutes);
app.use('/api/googlemaps', googlemapsRoutes);
app.use('/api/scrape', require('./routes/scraper/batchScrapeRoutes'));
app.use('/api/scraper', scraperRoutes);
app.use('/api/scraper', importRoutes);
app.use('/api/scraper/keys', apiKeyRoutes);
app.use('/api/apikeys', apiKeyRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/ai-email', aiEmailRoutes);
app.use('/api/email-outreach', emailOutreachRoutes);
app.use('/api/email', smtpSendRoutes);
app.use('/api/automation/n8n', n8nIntegrationRoutes);
app.use('/api/automation/workflows', workflowEngineRoutes);
app.use('/api/automation', emailAutomationRoutes);
app.use('/api/email-discovery', emailDiscoveryRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/inbox', inboxRoutes);
app.use('/api/deals', dealRoutes);
app.use('/api/analytics', analyticsRoutes);

// Health Check
app.get('/', (req, res) => {
  res.send('Backend Server is Running...');
});

// Port Configuration
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
🚀 Server initialized!
📶 Mode: ${process.env.NODE_ENV}
🔌 Port: ${PORT}
  `);

  // Initialize 24/7 Autonomous Pipeline Worker & Follow-Up Sequence Worker
  const leadPipelineQueueWorker = require('./workers/leadPipelineQueueWorker');
  leadPipelineQueueWorker.start();

  const followupSequenceWorker = require('./workers/followupSequenceWorker');
  followupSequenceWorker.start();
});

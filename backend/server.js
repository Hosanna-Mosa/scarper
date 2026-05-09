require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const testRoutes = require('./routes/testRoutes');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const envRoutes = require('./routes/envRoutes');
const justdialRoutes = require('./routes/justdialRoutes');
const googlemapsRoutes = require('./routes/googlemapsRoutes');
const scraperRoutes = require('./routes/scraperRoutes');
const apiKeyRoutes = require('./routes/apiKeyRoutes');

// Initialize Express
const app = express();

// Connect to MongoDB
connectDB();

// Middleware
// CORS Configuration
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['https://env.triozen.tech', 'http://localhost:8080', 'http://localhost:5173'];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());

// Request Logging Middleware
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
app.use('/api/scraper', scraperRoutes);
app.use('/api/apikeys', apiKeyRoutes);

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
});

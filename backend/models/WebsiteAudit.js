const mongoose = require('mongoose');

const websiteAuditSchema = new mongoose.Schema({
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ScrapedLead',
    required: true,
    unique: true
  },
  domain: {
    type: String,
    required: true
  },
  seo: {
    title: String,
    description: String,
    hasH1: { type: Boolean, default: false },
    h1Count: { type: Number, default: 0 },
    missingMeta: { type: Boolean, default: false },
    openGraph: { type: Boolean, default: false }
  },
  performance: {
    hasImageAlt: { type: Boolean, default: false },
    loadTimeMs: { type: Number, default: 0 },
    pageSizeBytes: { type: Number, default: 0 }
  },
  security: {
    isHttps: { type: Boolean, default: false },
    hasSsl: { type: Boolean, default: false },
    securityHeaders: [String]
  },
  presence: {
    socialLinks: [String],
    phoneFound: String,
    emailFound: String,
    hasGoogleAnalytics: { type: Boolean, default: false },
    hasPixel: { type: Boolean, default: false },
    technologies: [String]
  },
  conversion: {
    hasCTA: { type: Boolean, default: false },
    hasBookingSystem: { type: Boolean, default: false },
    hasWhatsAppWidget: { type: Boolean, default: false }
  },
  auditScore: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
    default: 0
  },
  // NEW: Website Health Score & Summary Counts
  websiteHealthScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  summary: {
    brokenPages: { type: Number, default: 0 },
    brokenImages: { type: Number, default: 0 },
    brokenButtons: { type: Number, default: 0 },
    brokenForms: { type: Number, default: 0 },
    seoIssues: { type: Number, default: 0 },
    missingAltTags: { type: Number, default: 0 },
    securityIssues: { type: Number, default: 0 },
    performanceIssues: { type: Number, default: 0 }
  },
  // NEW: Internal Detailed Findings (CRM-only, not passed to external LLM emails)
  detailedFindings: {
    brokenPages: { type: Array, default: [] },
    brokenImages: { type: Array, default: [] },
    brokenButtons: { type: Array, default: [] },
    brokenForms: { type: Array, default: [] },
    seoIssues: { type: Array, default: [] },
    missingAltTags: { type: Array, default: [] },
    securityIssues: { type: Array, default: [] },
    performanceIssues: { type: Array, default: [] }
  }
}, { timestamps: true });

module.exports = mongoose.model('WebsiteAudit', websiteAuditSchema);

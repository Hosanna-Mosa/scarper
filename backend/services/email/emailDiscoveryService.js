const axios = require('axios');
const cheerio = require('cheerio');
const { URL } = require('url');
const ScrapedLead = require('../../models/ScrapedLead');
const n8nEventPublisher = require('../n8n/n8nEventPublisher');

class EmailDiscoveryService {
    constructor() {
        this.timeoutMs = 10000;
        this.maxPages = 10;
        this.maxDepth = 2;
        this.userAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

        // Blacklist patterns to ignore
        this.blacklistPrefixes = ['noreply', 'no-reply', 'donotreply', 'do_not_reply', 'test', 'example', 'user', 'name', 'your-email', 'email', 'sentry'];
        this.blacklistDomains = ['example.com', 'domain.com', 'sentry.io', 'wixpress.com', 'schema.org', 'gravatar.com', 'github.com'];
        this.invalidExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.css', '.js', '.woff', '.ttf', '.mp4'];

        // Role preference score weights
        this.rolePriority = [
            { pattern: /^contact@/i, score: 100 },
            { pattern: /^hello@/i, score: 90 },
            { pattern: /^info@/i, score: 85 },
            { pattern: /^sales@/i, score: 80 },
            { pattern: /^support@/i, score: 75 },
            { pattern: /^admin@/i, score: 70 },
            { pattern: /^office@/i, score: 65 }
        ];
    }

    /**
     * Pipeline Integration: Automatically process newly scraped leads asynchronously.
     * Rules:
     * 1. If Google Maps / Scraper provides an email -> set emailSource = 'GOOGLE_MAPS' & emailDiscoveryStatus = 'FOUND', skip crawl.
     * 2. If NO website -> set emailDiscoveryStatus = 'NOT_FOUND', skip crawl.
     * 3. If website exists & email missing -> set emailDiscoveryStatus = 'PENDING', queue discovery asynchronously in setImmediate.
     */
    async processNewScrapedLead(inputLead) {
        if (!inputLead) return null;
        const leadId = inputLead._id || inputLead.id;
        if (!leadId) return null;

        try {
            const lead = await ScrapedLead.findById(leadId);
            if (!lead) return null;

            // 1. Google Maps / Scraper already provided an email
            if (lead.email && lead.email.trim().length > 0) {
                lead.emailSource = lead.emailSource || 'GOOGLE_MAPS';
                lead.emailDiscoveryStatus = 'FOUND';
                await lead.save();
                return { skipped: true, reason: 'EXISTING_EMAIL', leadId: lead._id };
            }

            // 2. Lead has no website
            if (!lead.website || lead.website.trim().length === 0) {
                lead.emailDiscoveryStatus = 'NOT_FOUND';
                await lead.save();
                return { skipped: true, reason: 'NO_WEBSITE', leadId: lead._id };
            }

            // 3. Lead has website & missing email -> Queue discovery asynchronously
            lead.emailDiscoveryStatus = 'PENDING';
            await lead.save();

            // Queue discovery execution in non-blocking setImmediate (does not block scraper import)
            setImmediate(() => {
                this.discoverLeadEmail(lead._id).catch(err => {
                    console.error(`[Async Auto Email Discovery Failed for lead ${lead._id}]`, err.message);
                });
            });

            return { queued: true, leadId: lead._id };
        } catch (error) {
            console.error('[processNewScrapedLead Error]', error.message);
            return null;
        }
    }

    /**
     * Clean and normalize website URL string
     */
    normalizeUrl(rawUrl) {
        if (!rawUrl) return null;
        let url = rawUrl.trim();
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            url = 'https://' + url;
        }
        try {
            const parsed = new URL(url);
            return parsed.href;
        } catch (e) {
            return null;
        }
    }

    /**
     * Extracts and validates email addresses from raw text / HTML string
     */
    extractEmailsFromText(text, targetHostname = '') {
        if (!text) return [];
        const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
        const matches = text.match(emailRegex) || [];
        const validEmails = new Set();

        matches.forEach(rawEmail => {
            const email = rawEmail.toLowerCase().trim();
            
            // Check invalid file extensions in email string
            if (this.invalidExtensions.some(ext => email.endsWith(ext))) return;

            const [prefix, domain] = email.split('@');
            if (!prefix || !domain) return;

            // Check blacklist prefixes & domains
            if (this.blacklistPrefixes.some(p => prefix === p || prefix.startsWith(p + '+') || prefix.startsWith(p + '.'))) return;
            if (this.blacklistDomains.some(d => domain.includes(d))) return;

            validEmails.add(email);
        });

        return Array.from(validEmails);
    }

    /**
     * Ranks candidate emails by role relevance
     */
    rankBestEmail(emails) {
        if (!emails || emails.length === 0) return null;
        
        let bestEmail = null;
        let highestScore = -1;

        emails.forEach(email => {
            let score = 50; // Base score for valid email
            for (const item of this.rolePriority) {
                if (item.pattern.test(email)) {
                    score = item.score;
                    break;
                }
            }

            if (score > highestScore) {
                highestScore = score;
                bestEmail = email;
            }
        });

        return bestEmail || emails[0];
    }

    /**
     * Fetches page HTML safely with timeout and custom headers
     */
    async fetchPage(targetUrl) {
        try {
            const response = await axios.get(targetUrl, {
                timeout: this.timeoutMs,
                headers: {
                    'User-Agent': this.userAgent,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.9'
                },
                maxRedirects: 5,
                validateStatus: status => status >= 200 && status < 400
            });
            return response.data || '';
        } catch (error) {
            return null;
        }
    }

    /**
     * Discovers email for a single lead by crawling its website
     */
    async discoverLeadEmail(leadId) {
        const startTime = Date.now();
        const lead = await ScrapedLead.findById(leadId);

        if (!lead) {
            throw new Error(`Lead not found with ID: ${leadId}`);
        }

        // Rule 1: Never overwrite an existing Google Maps email
        if (lead.email && lead.email.trim() !== '') {
            lead.emailSource = lead.emailSource || 'GOOGLE_MAPS';
            lead.emailDiscoveryStatus = 'FOUND';
            await lead.save();
            return {
                leadId: lead._id,
                email: lead.email,
                source: lead.emailSource,
                status: 'FOUND',
                skipped: true,
                message: 'Existing email preserved'
            };
        }

        // Rule 2: Check website presence
        if (!lead.website || lead.website.trim() === '') {
            lead.emailDiscoveryStatus = 'NOT_FOUND';
            lead.emailDiscoveryAttempts = (lead.emailDiscoveryAttempts || 0) + 1;
            await lead.save();
            return {
                leadId: lead._id,
                email: null,
                source: null,
                status: 'NOT_FOUND',
                message: 'No website available for lead'
            };
        }

        const normalizedBaseUrl = this.normalizeUrl(lead.website);
        if (!normalizedBaseUrl) {
            lead.emailDiscoveryStatus = 'FAILED';
            lead.emailDiscoveryAttempts = (lead.emailDiscoveryAttempts || 0) + 1;
            await lead.save();
            return {
                leadId: lead._id,
                email: null,
                source: null,
                status: 'FAILED',
                message: 'Invalid website URL format'
            };
        }

        // Mark discovery in progress
        lead.emailDiscoveryStatus = 'DISCOVERING';
        lead.emailDiscoveryAttempts = (lead.emailDiscoveryAttempts || 0) + 1;
        await lead.save();

        n8nEventPublisher.publish('email.discovery.started', { leadId: lead._id, website: normalizedBaseUrl });

        const targetHost = new URL(normalizedBaseUrl).hostname.replace(/^www\./, '');
        const pagesToVisit = [normalizedBaseUrl];
        const visitedPages = new Set();
        const discoveredCandidateEmails = [];
        let sourceUrlFound = null;

        // Candidate page paths priority sequence
        const priorityPaths = [
            '/contact', '/contact-us', '/contactus', '/get-in-touch', '/reach-us', '/contact_us',
            '/about', '/about-us', '/who-we-are', '/our-story',
            '/team', '/our-team', '/staff', '/leadership',
            '/support', '/help',
            '/privacy', '/privacy-policy', '/terms'
        ];

        try {
            while (pagesToVisit.length > 0 && visitedPages.size < this.maxPages) {
                const currentUrl = pagesToVisit.shift();
                if (visitedPages.has(currentUrl)) continue;
                visitedPages.add(currentUrl);

                const html = await this.fetchPage(currentUrl);
                if (!html) continue;

                const $ = cheerio.load(html);

                // 1. Check mailto: links
                $('a[href^="mailto:"]').each((_, el) => {
                    const href = $(el).attr('href');
                    if (href) {
                        const rawMailto = href.replace(/^mailto:/i, '').split('?')[0];
                        const extracted = this.extractEmailsFromText(rawMailto, targetHost);
                        discoveredCandidateEmails.push(...extracted);
                        if (extracted.length > 0 && !sourceUrlFound) {
                            sourceUrlFound = currentUrl;
                        }
                    }
                });

                // 2. Check JSON-LD structured data
                $('script[type="application/ld+json"]').each((_, el) => {
                    try {
                        const jsonText = $(el).html();
                        const extracted = this.extractEmailsFromText(jsonText, targetHost);
                        discoveredCandidateEmails.push(...extracted);
                        if (extracted.length > 0 && !sourceUrlFound) {
                            sourceUrlFound = currentUrl;
                        }
                    } catch (e) {}
                });

                // 3. Check visible HTML text
                const bodyText = $('body').text();
                const textEmails = this.extractEmailsFromText(bodyText, targetHost);
                discoveredCandidateEmails.push(...textEmails);
                if (textEmails.length > 0 && !sourceUrlFound) {
                    sourceUrlFound = currentUrl;
                }

                // If emails discovered on homepage or contact page, we can evaluate
                if (discoveredCandidateEmails.length > 0 && (currentUrl === normalizedBaseUrl || currentUrl.includes('contact'))) {
                    // Fast path if high priority email found
                    const best = this.rankBestEmail(discoveredCandidateEmails);
                    if (best && /^contact@/i.test(best)) break;
                }

                // Enqueue discovered same-domain internal links if under maxPages
                if (visitedPages.size < this.maxPages) {
                    $('a[href]').each((_, el) => {
                        const href = $(el).attr('href');
                        if (!href) return;
                        try {
                            const resolvedUrl = new URL(href, normalizedBaseUrl).href;
                            const resolvedHost = new URL(resolvedUrl).hostname.replace(/^www\./, '');

                            if (resolvedHost === targetHost) {
                                const pathname = new URL(resolvedUrl).pathname.toLowerCase();
                                const isPriorityPath = priorityPaths.some(p => pathname.includes(p));

                                if (isPriorityPath && !visitedPages.has(resolvedUrl) && !pagesToVisit.includes(resolvedUrl)) {
                                    pagesToVisit.push(resolvedUrl);
                                }
                            }
                        } catch (e) {}
                    });
                }
            }

            const uniqueCandidates = Array.from(new Set(discoveredCandidateEmails));
            const bestEmail = this.rankBestEmail(uniqueCandidates);
            const duration = Date.now() - startTime;

            if (bestEmail) {
                lead.email = bestEmail;
                lead.emailSource = 'WEBSITE';
                lead.emailDiscoveryStatus = 'FOUND';
                lead.emailDiscoveredAt = new Date();
                lead.emailDiscoveryDuration = duration;
                lead.emailDiscoverySourceUrl = sourceUrlFound || normalizedBaseUrl;

                lead.emailDiscoveryLog.push({
                    url: normalizedBaseUrl,
                    pagesVisited: Array.from(visitedPages),
                    emailsFound: uniqueCandidates,
                    duration,
                    timestamp: new Date()
                });

                await lead.save();

                n8nEventPublisher.publish('email.discovery.completed', {
                    leadId: lead._id,
                    email: bestEmail,
                    source: 'WEBSITE',
                    sourceUrl: lead.emailDiscoverySourceUrl,
                    duration
                });

                return {
                    leadId: lead._id,
                    email: bestEmail,
                    source: 'WEBSITE',
                    status: 'FOUND',
                    duration,
                    pagesVisitedCount: visitedPages.size,
                    candidatesFound: uniqueCandidates.length
                };
            } else {
                lead.emailDiscoveryStatus = 'NOT_FOUND';
                lead.status = 'NO_EMAIL_LEAD';
                lead.emailDiscoveryDuration = duration;
                lead.emailDiscoveryLog.push({
                    url: normalizedBaseUrl,
                    pagesVisited: Array.from(visitedPages),
                    emailsFound: [],
                    duration,
                    timestamp: new Date()
                });

                await lead.save();

                n8nEventPublisher.publish('email.discovery.failed', {
                    leadId: lead._id,
                    website: normalizedBaseUrl,
                    reason: 'NO_EMAIL_MATCHED'
                });

                return {
                    leadId: lead._id,
                    email: null,
                    status: 'NOT_FOUND',
                    duration,
                    pagesVisitedCount: visitedPages.size
                };
            }

        } catch (error) {
            const duration = Date.now() - startTime;
            lead.emailDiscoveryStatus = 'FAILED';
            lead.emailDiscoveryDuration = duration;
            lead.emailDiscoveryLog.push({
                url: normalizedBaseUrl,
                pagesVisited: Array.from(visitedPages),
                emailsFound: [],
                duration,
                error: error.message,
                timestamp: new Date()
            });

            await lead.save();

            n8nEventPublisher.publish('email.discovery.failed', {
                leadId: lead._id,
                website: normalizedBaseUrl,
                error: error.message
            });

            return {
                leadId: lead._id,
                email: null,
                status: 'FAILED',
                error: error.message
            };
        }
    }

    /**
     * Batch discovery runner for eligible leads
     */
    async discoverBatchEmails({ leadIds = [], retryFailed = false, limit = 50 }) {
        let query = {};

        if (leadIds && leadIds.length > 0) {
            query._id = { $in: leadIds };
        } else {
            // Find leads missing email but with a valid website
            const statusFilter = retryFailed
                ? ['PENDING', 'FAILED', 'NOT_FOUND']
                : ['PENDING'];

            query = {
                $or: [{ email: null }, { email: '' }],
                website: { $ne: null, $ne: '' },
                emailDiscoveryStatus: { $in: statusFilter }
            };
        }

        const eligibleLeads = await ScrapedLead.find(query).limit(parseInt(limit, 10));
        const results = [];

        console.log(`[EmailDiscoveryService] Starting batch execution for ${eligibleLeads.length} leads`);

        for (const lead of eligibleLeads) {
            try {
                const res = await this.discoverLeadEmail(lead._id);
                results.push(res);
            } catch (err) {
                results.push({ leadId: lead._id, status: 'FAILED', error: err.message });
            }
        }

        return {
            totalProcessed: results.length,
            foundCount: results.filter(r => r.status === 'FOUND').length,
            notFoundCount: results.filter(r => r.status === 'NOT_FOUND').length,
            failedCount: results.filter(r => r.status === 'FAILED').length,
            results
        };
    }

    /**
     * Returns analytics dashboard metrics
     */
    async getMetrics() {
        const totalLeads = await ScrapedLead.countDocuments({});
        const withEmailTotal = await ScrapedLead.countDocuments({ email: { $exists: true, $ne: '' } });
        const fromGoogleMaps = await ScrapedLead.countDocuments({ emailSource: 'GOOGLE_MAPS', email: { $exists: true, $ne: '' } });
        const fromWebsite = await ScrapedLead.countDocuments({ emailSource: 'WEBSITE', email: { $exists: true, $ne: '' } });
        
        const pendingCount = await ScrapedLead.countDocuments({
            $or: [{ email: null }, { email: '' }],
            website: { $exists: true, $ne: '' },
            emailDiscoveryStatus: 'PENDING'
        });

        const foundCount = await ScrapedLead.countDocuments({ emailDiscoveryStatus: 'FOUND' });
        const notFoundCount = await ScrapedLead.countDocuments({ emailDiscoveryStatus: 'NOT_FOUND' });
        const failedCount = await ScrapedLead.countDocuments({ emailDiscoveryStatus: 'FAILED' });

        return {
            totalLeads,
            withEmailTotal,
            emailCoveragePercentage: totalLeads > 0 ? Math.round((withEmailTotal / totalLeads) * 100) : 0,
            breakdown: {
                googleMaps: fromGoogleMaps,
                websiteDiscovered: fromWebsite,
                manual: await ScrapedLead.countDocuments({ emailSource: 'MANUAL' })
            },
            discoveryEngineStatus: {
                pending: pendingCount,
                found: foundCount,
                notFound: notFoundCount,
                failed: failedCount
            }
        };
    }

    /**
     * Returns paginated discovery history logs
     */
    async getHistory({ page = 1, limit = 20, status }) {
        const pageNum = parseInt(page, 10);
        const limitNum = parseInt(limit, 10);
        const skipNum = (pageNum - 1) * limitNum;

        const query = { emailDiscoveryStatus: { $exists: true } };
        if (status) {
            query.emailDiscoveryStatus = status.toUpperCase();
        }

        const leads = await ScrapedLead.find(query)
            .select('businessName website email emailSource emailDiscoveryStatus emailDiscoveredAt emailDiscoveryDuration emailDiscoverySourceUrl emailDiscoveryLog createdAt')
            .sort({ updatedAt: -1 })
            .skip(skipNum)
            .limit(limitNum)
            .lean();

        const totalItems = await ScrapedLead.countDocuments(query);

        return {
            data: leads,
            pagination: {
                page: pageNum,
                limit: limitNum,
                totalItems,
                totalPages: Math.ceil(totalItems / limitNum)
            }
        };
    }
}

module.exports = new EmailDiscoveryService();

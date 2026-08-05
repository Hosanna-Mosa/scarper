const axios = require('axios');
const cheerio = require('cheerio');
const tls = require('tls');
const https = require('https');
const ScrapedLead = require('../../models/ScrapedLead');
const WebsiteAudit = require('../../models/WebsiteAudit');

// Agent for bypassing self-signed or invalid SSL cert blocks during crawler fetch
const httpsAgent = new https.Agent({ rejectUnauthorized: false });
const defaultHeaders = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache'
};

// Helper to check SSL certificate on port 443
const checkSSLCertificate = (hostname) => {
    return new Promise((resolve) => {
        const cleanHost = hostname
            .replace(/^(https?:\/\/)?(www\.)?/, '')
            .split('/')[0]
            .split(':')[0];

        const socket = tls.connect({
            host: cleanHost,
            port: 443,
            servername: cleanHost,
            rejectUnauthorized: false
        }, () => {
            const cert = socket.getPeerCertificate();
            const authorized = socket.authorized;
            socket.end();

            if (!cert || Object.keys(cert).length === 0) {
                resolve({ hasSsl: false, error: 'No certificate returned' });
            } else {
                resolve({
                    hasSsl: authorized,
                    issuer: cert.issuer?.O || cert.issuer?.CN || 'Unknown',
                    validFrom: cert.valid_from,
                    validTo: cert.valid_to,
                    daysRemaining: Math.max(0, Math.floor((new Date(cert.valid_to) - new Date()) / (1000 * 60 * 60 * 24)))
                });
            }
        });

        socket.on('error', (err) => {
            resolve({ hasSsl: false, error: err.message });
        });

        socket.setTimeout(4000);
        socket.on('timeout', () => {
            socket.destroy();
            resolve({ hasSsl: false, error: 'Connection timeout' });
        });
    });
};

const auditService = {
    performAudit: async (leadId) => {
        const lead = await ScrapedLead.findById(leadId);
        if (!lead) throw new Error('Lead not found');

        let websiteUrl = lead.website;
        if (!websiteUrl) throw new Error('Lead has no website associated');

        // Normalize URL to have a protocol
        if (!/^https?:\/\//i.test(websiteUrl)) {
            websiteUrl = `http://${websiteUrl}`;
        }

        const urlObj = new URL(websiteUrl);
        const domain = urlObj.hostname;

        // Step 1: Initialize default audit metrics with Summary Counts and Detailed Findings
        const auditData = {
            leadId: lead._id,
            domain,
            seo: {
                title: '',
                description: '',
                hasH1: false,
                h1Count: 0,
                missingMeta: false,
                openGraph: false
            },
            performance: {
                hasImageAlt: true,
                loadTimeMs: 0,
                pageSizeBytes: 0
            },
            security: {
                isHttps: websiteUrl.startsWith('https://'),
                hasSsl: false,
                securityHeaders: []
            },
            presence: {
                socialLinks: [],
                phoneFound: '',
                emailFound: '',
                hasGoogleAnalytics: false,
                hasPixel: false,
                technologies: []
            },
            conversion: {
                hasCTA: false,
                hasBookingSystem: false,
                hasWhatsAppWidget: false
            },
            auditScore: 0,
            websiteHealthScore: 0,
            summary: {
                brokenPages: 0,
                brokenImages: 0,
                brokenButtons: 0,
                brokenForms: 0,
                seoIssues: 0,
                missingAltTags: 0,
                securityIssues: 0,
                performanceIssues: 0
            },
            detailedFindings: {
                brokenPages: [],
                brokenImages: [],
                brokenButtons: [],
                brokenForms: [],
                seoIssues: [],
                missingAltTags: [],
                securityIssues: [],
                performanceIssues: []
            }
        };

        // Step 2: Fetch SSL Certificate Details
        const sslResult = await checkSSLCertificate(domain);
        auditData.security.hasSsl = sslResult.hasSsl;

        // Step 3: Fetch HTML Content and measure Page Load Time
        const startTime = Date.now();
        let html = '';
        let responseHeaders = {};

        try {
            const response = await axios.get(websiteUrl, {
                headers: defaultHeaders,
                httpsAgent,
                timeout: 10000,
                maxRedirects: 5,
                validateStatus: (status) => status < 500
            });
            html = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
            auditData.performance.loadTimeMs = Date.now() - startTime;
            auditData.performance.pageSizeBytes = Buffer.byteLength(html, 'utf8');
            responseHeaders = response.headers || {};

            const finalUrl = response.request?.res?.responseUrl || websiteUrl;
            if (finalUrl.startsWith('https://')) {
                auditData.security.isHttps = true;
            }

            const securityHeaderKeys = [
                'strict-transport-security', 
                'x-frame-options', 
                'x-content-type-options', 
                'content-security-policy',
                'referrer-policy'
            ];
            securityHeaderKeys.forEach(h => {
                if (responseHeaders[h]) auditData.security.securityHeaders.push(`${h}: ${responseHeaders[h]}`);
            });

        } catch (error) {
            console.error(`[Audit Service] Primary crawler failed for ${websiteUrl}:`, error.message);
            try {
                const altUrl = websiteUrl.startsWith('https://') 
                    ? websiteUrl.replace('https://', 'http://') 
                    : websiteUrl.replace('http://', 'https://');
                const altResponse = await axios.get(altUrl, {
                    headers: defaultHeaders,
                    httpsAgent,
                    timeout: 10000,
                    maxRedirects: 5,
                    validateStatus: (status) => status < 500
                });
                html = typeof altResponse.data === 'string' ? altResponse.data : JSON.stringify(altResponse.data);
                auditData.performance.loadTimeMs = Date.now() - startTime;
                auditData.performance.pageSizeBytes = Buffer.byteLength(html, 'utf8');
                responseHeaders = altResponse.headers || {};
            } catch (altErr) {
                console.error(`[Audit Service] Fallback crawler also failed for ${websiteUrl}:`, altErr.message);
                auditData.detailedFindings.brokenPages.push({
                    page: '/',
                    url: websiteUrl,
                    status: 500,
                    reason: `Website connection failed: ${error.message}`
                });
            }
        }

        if (html) {
            const $ = cheerio.load(html);

            // 1. SEO Audit & Detailed Findings
            auditData.seo.title = $('title').text().trim() || '';
            auditData.seo.description = $('meta[name="description"]').attr('content')?.trim() || '';
            auditData.seo.h1Count = $('h1').length;
            auditData.seo.hasH1 = auditData.seo.h1Count === 1;
            auditData.seo.missingMeta = !auditData.seo.title || !auditData.seo.description;
            auditData.seo.openGraph = $('meta[property^="og:"]').length > 0;
            const hasCanonical = $('link[rel="canonical"]').length > 0;
            const hasRobots = $('meta[name="robots"]').length > 0;

            if (!auditData.seo.title) {
                auditData.detailedFindings.seoIssues.push({ page: '/', issue: 'Missing Title Tag' });
            }
            if (!auditData.seo.description) {
                auditData.detailedFindings.seoIssues.push({ page: '/', issue: 'Missing Meta Description' });
            }
            if (auditData.seo.h1Count === 0) {
                auditData.detailedFindings.seoIssues.push({ page: '/', issue: 'Missing H1 Heading Tag' });
            } else if (auditData.seo.h1Count > 1) {
                auditData.detailedFindings.seoIssues.push({ page: '/', issue: `Multiple H1 Tags Found (${auditData.seo.h1Count} H1 tags)` });
            }
            if (!auditData.seo.openGraph) {
                auditData.detailedFindings.seoIssues.push({ page: '/', issue: 'Missing OpenGraph Social Meta Tags' });
            }
            if (!hasCanonical) {
                auditData.detailedFindings.seoIssues.push({ page: '/', issue: 'Missing Canonical Link Tag' });
            }
            if (!hasRobots) {
                auditData.detailedFindings.seoIssues.push({ page: '/', issue: 'Missing Meta Robots Directive' });
            }

            // 2. Performance: Alt Tags & Detailed Findings
            const totalImages = $('img').length;
            if (totalImages > 0) {
                let imagesWithoutAlt = 0;
                $('img').each((i, el) => {
                    const alt = $(el).attr('alt');
                    const src = $(el).attr('src') || 'image.png';
                    if (!alt || alt.trim() === '') {
                        imagesWithoutAlt++;
                        auditData.detailedFindings.missingAltTags.push({
                            page: '/',
                            image: src
                        });
                    }
                });
                if (imagesWithoutAlt / totalImages > 0.3) {
                    auditData.performance.hasImageAlt = false;
                }
            }

            // Performance: Load Time, Payload, JS/CSS Count
            const jsScriptCount = $('script[src]').length;
            const cssStyleCount = $('link[rel="stylesheet"]').length;

            if (auditData.performance.loadTimeMs > 3000) {
                auditData.detailedFindings.performanceIssues.push({
                    issue: `Slow Page Load Time (${(auditData.performance.loadTimeMs / 1000).toFixed(1)}s)`
                });
            }
            if (auditData.performance.pageSizeBytes > 2000000) {
                auditData.detailedFindings.performanceIssues.push({
                    issue: `Large Page Size Payload (${(auditData.performance.pageSizeBytes / (1024 * 1024)).toFixed(1)}MB)`
                });
            }
            if (jsScriptCount > 10) {
                auditData.detailedFindings.performanceIssues.push({
                    issue: `Excessive JavaScript Requests (${jsScriptCount} script files)`
                });
            }
            if (cssStyleCount > 5) {
                auditData.detailedFindings.performanceIssues.push({
                    issue: `Excessive CSS Stylesheet Requests (${cssStyleCount} CSS files)`
                });
            }

            // 3. Security Detailed Findings
            if (!auditData.security.isHttps) {
                auditData.detailedFindings.securityIssues.push({ issue: 'Insecure Protocol (HTTP connection)' });
            }
            if (!auditData.security.hasSsl) {
                auditData.detailedFindings.securityIssues.push({ issue: 'Missing SSL Security Certificate' });
            }
            if (!responseHeaders['strict-transport-security']) {
                auditData.detailedFindings.securityIssues.push({ issue: 'Missing Strict-Transport-Security (HSTS) Header' });
            }
            if (!responseHeaders['content-security-policy']) {
                auditData.detailedFindings.securityIssues.push({ issue: 'Missing Content-Security-Policy (CSP) Header' });
            }
            if (!responseHeaders['x-frame-options']) {
                auditData.detailedFindings.securityIssues.push({ issue: 'Missing X-Frame-Options Header' });
            }
            if (!responseHeaders['x-content-type-options']) {
                auditData.detailedFindings.securityIssues.push({ issue: 'Missing X-Content-Type-Options Header' });
            }
            if (!responseHeaders['referrer-policy']) {
                auditData.detailedFindings.securityIssues.push({ issue: 'Missing Referrer-Policy Header' });
            }

            // 4. Broken Buttons Inspection
            $('button, a').each((i, el) => {
                const text = $(el).text().trim() || 'Unlabeled Action';
                const href = $(el).attr('href');
                if (href === '#' || href === 'javascript:void(0)' || href === '') {
                    auditData.detailedFindings.brokenButtons.push({
                        page: '/',
                        text: text.slice(0, 40),
                        href: href || 'EMPTY',
                        issue: 'Unbound button action or empty href destination'
                    });
                }
            });

            // 5. Broken Forms Inspection
            $('form').each((i, el) => {
                const action = $(el).attr('action');
                const method = $(el).attr('method');
                const hasSubmit = $(el).find('button[type="submit"], input[type="submit"]').length > 0;
                
                if (!action) {
                    auditData.detailedFindings.brokenForms.push({ page: '/', issue: 'Missing form action attribute' });
                }
                if (!method) {
                    auditData.detailedFindings.brokenForms.push({ page: '/', issue: 'Missing form HTTP method attribute' });
                }
                if (!hasSubmit) {
                    auditData.detailedFindings.brokenForms.push({ page: '/', issue: 'Form lacks primary submit button' });
                }
            });

            // 6. Internal Link Verification (Sampling internal pages for 404/500 broken pages)
            const internalLinks = new Set();
            $('a[href]').each((i, el) => {
                const href = $(el).attr('href');
                if (href && href.startsWith('/') && !href.startsWith('//') && href.length > 1) {
                    internalLinks.add(href);
                }
            });

            const linkArray = Array.from(internalLinks).slice(0, 6);
            for (const linkPath of linkArray) {
                const fullLinkUrl = `${urlObj.origin}${linkPath}`;
                try {
                    const checkRes = await axios.head(fullLinkUrl, {
                        headers: defaultHeaders,
                        httpsAgent,
                        timeout: 4000,
                        validateStatus: (status) => status < 500
                    });
                    if (checkRes.status >= 400) {
                        auditData.detailedFindings.brokenPages.push({
                            page: linkPath,
                            url: fullLinkUrl,
                            status: checkRes.status,
                            reason: `HTTP ${checkRes.status} Error`
                        });
                    }
                } catch (linkErr) {
                    const status = linkErr.response?.status || 404;
                    auditData.detailedFindings.brokenPages.push({
                        page: linkPath,
                        url: fullLinkUrl,
                        status,
                        reason: linkErr.message || 'Page Not Found'
                    });
                }
            }

            // 7. Broken Images Inspection (Sample up to 8 images)
            const imgSample = $('img').toArray().slice(0, 8);
            for (const imgEl of imgSample) {
                const src = $(imgEl).attr('src');
                if (src && !src.startsWith('data:')) {
                    const imgUrl = src.startsWith('http') ? src : `${urlObj.origin}${src.startsWith('/') ? '' : '/'}${src}`;
                    try {
                        const imgRes = await axios.head(imgUrl, {
                            headers: defaultHeaders,
                            httpsAgent,
                            timeout: 3000,
                            validateStatus: (status) => status < 500
                        });
                        if (imgRes.status >= 400) {
                            auditData.detailedFindings.brokenImages.push({
                                page: '/',
                                image: src,
                                status: imgRes.status
                            });
                        }
                    } catch (imgErr) {
                        auditData.detailedFindings.brokenImages.push({
                            page: '/',
                            image: src,
                            status: imgErr.response?.status || 404
                        });
                    }
                }
            }

            // 8. Presence & Technologies Detection
            const scriptsText = $('script').map((i, el) => $(el).attr('src') || $(el).html() || '').get().join(' ');
            auditData.presence.hasGoogleAnalytics = /gtag|google-analytics|ga\(|G-/i.test(scriptsText);
            auditData.presence.hasPixel = /connect\.facebook\.net|fbpixel|fbq\(/i.test(scriptsText);

            const bodyHtml = $('body').html() || '';
            if (bodyHtml.includes('/wp-content/') || bodyHtml.includes('/wp-includes/')) {
                auditData.presence.technologies.push('WordPress');
            }
            if (bodyHtml.includes('cdn.shopify.com') || bodyHtml.includes('shopify-features')) {
                auditData.presence.technologies.push('Shopify');
            }
            if (html.includes('data-wf-page') || html.includes('data-wf-site') || html.includes('w-slider-mask')) {
                auditData.presence.technologies.push('Webflow');
            }
            if (html.includes('__next') || html.includes('id="__NEXT_DATA__"')) {
                auditData.presence.technologies.push('Next.js');
            }
            if (scriptsText.includes('react.production') || scriptsText.includes('react-dom')) {
                auditData.presence.technologies.push('React');
            }

            $('a').each((i, el) => {
                const href = $(el).attr('href');
                if (href && /facebook\.com|instagram\.com|linkedin\.com|twitter\.com|x\.com|youtube\.com/i.test(href)) {
                    auditData.presence.socialLinks.push(href);
                }
            });
            auditData.presence.socialLinks = [...new Set(auditData.presence.socialLinks)];

            const mailtoLink = $('a[href^="mailto:"]').first().attr('href');
            if (mailtoLink) {
                auditData.presence.emailFound = mailtoLink.replace('mailto:', '').trim();
            } else {
                const emailMatch = html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
                if (emailMatch) auditData.presence.emailFound = emailMatch[0];
            }

            const telLink = $('a[href^="tel:"]').first().attr('href');
            if (telLink) {
                auditData.presence.phoneFound = telLink.replace('tel:', '').trim();
            } else {
                const phoneMatch = html.match(/[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{4,6}/);
                if (phoneMatch) auditData.presence.phoneFound = phoneMatch[0];
            }

            const ctaRegex = /book|schedule|contact|quote|reserve|appointment|get-started|buy-now|order/i;
            $('a, button').each((i, el) => {
                const text = $(el).text().trim();
                const id = $(el).attr('id') || '';
                const className = $(el).attr('class') || '';
                if (ctaRegex.test(text) || ctaRegex.test(id) || ctaRegex.test(className)) {
                    auditData.conversion.hasCTA = true;
                    return false;
                }
            });

            if (/calendly\.com|acuityscheduling\.com|appointy\.com|bookingbug|simplybook/i.test(scriptsText) || 
                /calendly\.com|acuityscheduling\.com/i.test(html)) {
                auditData.conversion.hasBookingSystem = true;
            }

            if (/wa\.me|api\.whatsapp\.com/i.test(html) || scriptsText.includes('whatsapp')) {
                auditData.conversion.hasWhatsAppWidget = true;
            }
        }

        // Step 5: Compute Programmatic Score & Health Score
        let score = 0;
        if (auditData.security.hasSsl) score += 20;
        if (auditData.security.isHttps) score += 10;
        if (auditData.seo.title && auditData.seo.description) score += 15;
        if (auditData.seo.hasH1) score += 10;
        if (auditData.seo.openGraph) score += 5;
        if (auditData.performance.hasImageAlt) score += 10;
        if (auditData.performance.loadTimeMs > 0 && auditData.performance.loadTimeMs < 3000) score += 10;
        if (auditData.conversion.hasCTA) score += 10;
        if (auditData.presence.emailFound || auditData.presence.phoneFound) score += 10;

        auditData.auditScore = score;
        auditData.websiteHealthScore = score;

        // Step 6: Compute Summary Counts
        auditData.summary = {
            brokenPages: auditData.detailedFindings.brokenPages.length,
            brokenImages: auditData.detailedFindings.brokenImages.length,
            brokenButtons: auditData.detailedFindings.brokenButtons.length,
            brokenForms: auditData.detailedFindings.brokenForms.length,
            seoIssues: auditData.detailedFindings.seoIssues.length,
            missingAltTags: auditData.detailedFindings.missingAltTags.length,
            securityIssues: auditData.detailedFindings.securityIssues.length,
            performanceIssues: auditData.detailedFindings.performanceIssues.length
        };

        // Step 7: Save Audit details to DB and update lead status
        const savedAudit = await WebsiteAudit.findOneAndUpdate(
            { leadId: lead._id },
            auditData,
            { upsert: true, new: true }
        );

        lead.auditStatus = 'Completed';
        await lead.save();

        return savedAudit;
    }
};

module.exports = auditService;

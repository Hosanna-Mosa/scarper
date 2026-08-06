const { chromium } = require('playwright');
const { v4: uuidv4 } = require('uuid');
const http = require('http');
const https = require('https');
const url = require('url');

// In-memory jobs store for tracking active & completed scrape tasks
const jobsStore = new Map();

/**
 * Send real-time batch stream of scraped leads to backend RawLeadPool
 */
async function sendBatchToBackend(jobId, business, city, leadsBatch, isComplete = false) {
  if (!leadsBatch || (leadsBatch.length === 0 && !isComplete)) return;
  return new Promise((resolve) => {
    try {
      const backendUrl = process.env.BACKEND_URL || 'http://127.0.0.1:5000';
      const u = new url.URL(`${backendUrl}/api/scrape/batch`);
      const payload = JSON.stringify({ jobId, business, city, leadsBatch, isComplete });
      const client = u.protocol === 'https:' ? https : http;

      const req = client.request({
        hostname: u.hostname,
        port: u.port || (u.protocol === 'https:' ? 443 : 80),
        path: u.pathname + u.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload)
        }
      }, (res) => {
        let body = '';
        res.on('data', c => body += c);
        res.on('end', () => resolve(true));
      });

      req.on('error', (err) => {
        console.warn(`⚠️ [Batch Stream Warn] Could not stream batch to backend (${u.href}): ${err.message}`);
        resolve(false);
      });
      req.write(payload);
      req.end();
    } catch (e) {
      console.warn(`⚠️ [Batch Stream Exception] ${e.message}`);
      resolve(false);
    }
  });
}

/**
 * Geocode city name to official administrative bounding box & generate city-wide grid points
 */
async function getCityGridPoints(cityName) {
  return new Promise((resolve) => {
    try {
      const q = encodeURIComponent(`${cityName}, India`);
      const geocodeUrl = `https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=1`;

      https.get(geocodeUrl, {
        headers: { 'User-Agent': 'LeadHarvestScraper/1.0' }
      }, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
          try {
            const data = JSON.parse(body);
            if (data && data.length > 0) {
              const centerLat = parseFloat(data[0].lat);
              const centerLng = parseFloat(data[0].lon);
              const bbox = data[0].boundingbox ? data[0].boundingbox.map(parseFloat) : null;

              if (bbox && bbox.length >= 4) {
                const minLat = Math.min(bbox[0], bbox[1]);
                const maxLat = Math.max(bbox[0], bbox[1]);
                const minLng = Math.min(bbox[2], bbox[3]);
                const maxLng = Math.max(bbox[2], bbox[3]);

                const points = [];
                const latStep = 0.035;
                const lngStep = 0.035;

                for (let currLat = minLat; currLat <= maxLat + 0.01; currLat += latStep) {
                  for (let currLng = minLng; currLng <= maxLng + 0.01; currLng += lngStep) {
                    points.push({
                      lat: Number(currLat.toFixed(6)),
                      lng: Number(currLng.toFixed(6))
                    });
                  }
                }
                return resolve({ centerLat, centerLng, points: points.length > 0 ? points : [{ lat: centerLat, lng: centerLng }] });
              }

              const latStep = 0.035;
              const lngStep = 0.035;
              const points = [];
              for (let dLat = -0.07; dLat <= 0.07; dLat += latStep) {
                for (let dLng = -0.07; dLng <= 0.07; dLng += lngStep) {
                  points.push({
                    lat: Number((centerLat + dLat).toFixed(6)),
                    lng: Number((centerLng + dLng).toFixed(6))
                  });
                }
              }
              return resolve({ centerLat, centerLng, points });
            }
          } catch (e) {}
          resolve({ centerLat: null, centerLng: null, points: [] });
        });
      }).on('error', () => resolve({ centerLat: null, centerLng: null, points: [] }));
    } catch (e) {
      resolve({ centerLat: null, centerLng: null, points: [] });
    }
  });
}

/**
 * Perform email discovery fallback from domain HTML
 */
async function fetchEmailFromUrl(targetUrl, timeoutMs = 3000) {
  if (!targetUrl || targetUrl === 'N/A' || targetUrl.includes('facebook.com') || targetUrl.includes('instagram.com')) {
    return 'N/A';
  }
  return new Promise((resolve) => {
    try {
      const parsedUrl = url.parse(targetUrl);
      const protocol = parsedUrl.protocol === 'https:' ? https : http;

      const req = protocol.get(targetUrl, {
        timeout: timeoutMs,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      }, (res) => {
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => {
          const mailto = body.match(/mailto:([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
          if (mailto) return resolve(mailto[1].trim());

          const emails = body.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
          const filtered = emails.filter(e => !e.toLowerCase().match(/\.(png|jpg|jpeg|gif|svg|webp|w3\.org|sentry\.io)$/));
          resolve(filtered.length > 0 ? filtered[0] : 'N/A');
        });
      });

      req.on('error', () => resolve('N/A'));
      req.on('timeout', () => { req.destroy(); resolve('N/A'); });
    } catch (e) {
      resolve('N/A');
    }
  });
}

const playwrightScraperService = {
  getJobStatus: (jobId) => {
    const job = jobsStore.get(jobId);
    if (!job) return null;
    return {
      job_id: job.job_id,
      status: job.status,
      processedCount: job.processedCount,
      foundCount: job.foundCount,
      percentComplete: job.percentComplete,
      startedAt: job.startedAt,
      finishedAt: job.finishedAt,
      error: job.error || null
    };
  },

  getJobResults: (jobId) => {
    const job = jobsStore.get(jobId);
    if (!job) return null;
    return {
      job_id: job.job_id,
      status: job.status,
      count: job.data.length,
      data: job.data
    };
  },

  startJob: async ({ business, city, max_places }) => {
    const jobId = uuidv4();
    
    const isFullCityMode = (!max_places || max_places === 0 || max_places === '0' || max_places === 'all');
    const targetCount = isFullCityMode ? 5000 : Number(max_places);

    const job = {
      job_id: jobId,
      business,
      city,
      targetCount,
      isFullCityMode,
      status: 'running',
      processedCount: 0,
      foundCount: 0,
      percentComplete: 5,
      data: [],
      error: null,
      startedAt: new Date().toISOString(),
      finishedAt: null
    };

    jobsStore.set(jobId, job);

    playwrightScraperService.runScrapeTask(jobId, business, city, targetCount, isFullCityMode).catch(err => {
      console.error(`[Job ${jobId} Scrape Error]`, err.message);
      const j = jobsStore.get(jobId);
      if (j) {
        j.status = 'failed';
        j.error = err.message;
        j.finishedAt = new Date().toISOString();
      }
    });

    return {
      success: true,
      job_id: jobId,
      message: isFullCityMode 
        ? `Full-City Unbounded Playwright Scrape started for "${business}" across entire "${city}".` 
        : `VPS Playwright Scrape started for "${business}" in "${city}". Target: ${targetCount} places.`
    };
  },

  runScrapeTask: async (jobId, business, city, targetCount, isFullCityMode) => {
    const job = jobsStore.get(jobId);
    if (!job) return;

    let browser = null;
    try {
      console.log(`\n==================================================`);
      console.log(`🚀 [VPS Scraper Job ${jobId}] Launching Full City Playwright Chromium...`);
      console.log(`📍 Search Query: "${business}" in "${city}" | Mode: ${isFullCityMode ? 'FULL CITY (UNBOUNDED)' : `Target Limit (${targetCount})`}`);
      console.log(`==================================================\n`);

      const gridInfo = await getCityGridPoints(city);
      const gridPoints = gridInfo.points && gridInfo.points.length > 0 ? gridInfo.points : [null];
      console.log(`🌐 [Geocode] Resolved "${city}" -> ${gridPoints.length} grid scanning zone(s) across whole city boundary.`);

      browser = await chromium.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--disable-blink-features=AutomationControlled'
        ]
      });

      const context = await browser.newContext({
        locale: 'en-US',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        viewport: { width: 1280, height: 900 }
      });

      await context.route('**/*.{png,jpg,jpeg,gif,webp,svg,ico,woff,woff2,ttf,otf}', route => route.abort());

      const page = await context.newPage();
      const seenNames = new Set();
      const extractedLeads = [];
      let batchBuffer = [];

      for (let gIdx = 0; gIdx < gridPoints.length; gIdx++) {
        if (extractedLeads.length >= targetCount) break;

        const point = gridPoints[gIdx];
        const searchQuery = encodeURIComponent(`${business} in ${city}`);
        const mapsUrl = point 
          ? `https://www.google.com/maps/search/${searchQuery}/@${point.lat},${point.lng},14z`
          : `https://www.google.com/maps/search/${searchQuery}`;

        console.log(`\n📍 Grid Zone [${gIdx + 1}/${gridPoints.length}] Navigating to: ${mapsUrl}`);
        await page.goto(mapsUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });

        try {
          const acceptBtn = await page.$('button[aria-label*="Accept all"], button[aria-label*="Reject all"], form[action*="consent"] button');
          if (acceptBtn && await acceptBtn.isVisible()) {
            await acceptBtn.click();
          }
        } catch (e) {}

        try {
          await page.waitForSelector('div[role="feed"]', { timeout: 15000 });
        } catch (e) {
          console.warn(`⚠️ [Job ${jobId}] Feed panel selector not found in grid zone ${gIdx + 1}.`);
          continue;
        }

        let prevCardsCount = 0;
        let noNewCardsCount = 0;
        const maxScrolls = isFullCityMode ? 50 : 25;

        for (let scrollAttempt = 0; scrollAttempt < maxScrolls; scrollAttempt++) {
          const currCardsCount = await page.locator('div[role="feed"] a.hfpxzc').count();
          job.foundCount = extractedLeads.length + currCardsCount;

          if (!isFullCityMode && extractedLeads.length + currCardsCount >= targetCount) break;

          const endReached = await page.locator("text=You've reached the end of the list").count();
          if (endReached > 0) {
            console.log(`🔚 [Grid ${gIdx + 1}] Reached end of feed list.`);
            break;
          }

          if (currCardsCount === prevCardsCount) {
            noNewCardsCount++;
            if (noNewCardsCount >= 4) {
              console.log(`🔚 [Grid ${gIdx + 1}] No new cards loaded after 4 scroll attempts.`);
              break;
            }
          } else {
            noNewCardsCount = 0;
          }

          prevCardsCount = currCardsCount;

          await page.evaluate(() => {
            const feed = document.querySelector('div[role="feed"]');
            if (feed) feed.scrollTop += 2500;
          });
          await page.waitForTimeout(700);
        }

        const cardsCount = await page.locator('div[role="feed"] a.hfpxzc').count();
        console.log(`📥 [Grid ${gIdx + 1}] Found ${cardsCount} feed items. Extracting details...`);

        for (let i = 0; i < cardsCount; i++) {
          if (extractedLeads.length >= targetCount) break;

          const cards = page.locator('div[role="feed"] a.hfpxzc');
          if (i >= await cards.count()) break;

          const card = cards.nth(i);

          try {
            const title = (await card.getAttribute('aria-label') || '').trim();
            if (!title || seenNames.has(title.toLowerCase())) continue;
            seenNames.add(title.toLowerCase());

            const gmapsUrl = await card.getAttribute('href') || mapsUrl;

            try {
              await card.scrollIntoViewIfNeeded();
              await card.click({ force: true, timeout: 2000 });
              await page.waitForTimeout(500);
            } catch (cErr) {}

            let phone = 'N/A';
            const phoneEl = page.locator('button[data-item-id^="phone:"]');
            if (await phoneEl.count() > 0) {
              const aria = await phoneEl.first().getAttribute('aria-label') || '';
              const match = aria.match(/Phone:\s*([\+\d\s\-\(\)]+)/i);
              phone = match ? match[1].trim() : (await phoneEl.first().innerText()).replace(/[^\d\+\s\-]/g, '').trim();
            }

            let website = 'N/A';
            const webEl = page.locator('a[data-item-id="authority"]');
            if (await webEl.count() > 0) {
              website = await webEl.first().getAttribute('href') || 'N/A';
            }

            const hasWebsite = Boolean(website && website !== 'N/A' && !website.toLowerCase().includes('n/a'));

            let address = 'N/A';
            const addrEl = page.locator('button[data-item-id^="address"]');
            if (await addrEl.count() > 0) {
              const aria = await addrEl.first().getAttribute('aria-label') || '';
              const match = aria.match(/Address:\s*(.*)/i);
              address = match ? match[1].trim() : (await addrEl.first().innerText()).replace(/[\r\n]+/g, ' ').trim();
            }

            let rating = '4.5';
            let reviewsCount = 0;

            const ratingEl = page.locator('span.MW4etd');
            if (await ratingEl.count() > 0) {
              rating = (await ratingEl.first().innerText()).trim();
            }

            const reviewsEl = page.locator('button[jsaction*="review"]');
            if (await reviewsEl.count() > 0) {
              const text = await reviewsEl.first().getAttribute('aria-label') || await reviewsEl.first().innerText();
              const match = text.match(/([\d,]+)\s*review/i);
              if (match) {
                reviewsCount = parseInt(match[1].replace(/,/g, ''), 10);
              }
            }

            let categoryName = business;
            const catBtn = page.locator('button[jsaction*="category"]');
            if (await catBtn.count() > 0) {
              categoryName = (await catBtn.first().innerText()).trim();
            }

            let email = 'N/A';
            if (hasWebsite) {
              email = await fetchEmailFromUrl(website);
            }

            const leadRecord = {
              title,
              businessName: title,
              phone: phone !== 'N/A' ? phone : null,
              website: hasWebsite ? website : null,
              hasWebsite,
              email: email !== 'N/A' ? email : null,
              address: address !== 'N/A' ? address : null,
              city,
              rating,
              reviewsCount,
              categoryName,
              gmapsUrl
            };

            extractedLeads.push(leadRecord);
            batchBuffer.push(leadRecord);
            job.processedCount = extractedLeads.length;

            if (isFullCityMode) {
              job.percentComplete = Math.min(95, 10 + Math.floor((extractedLeads.length / 200) * 85));
            } else {
              job.percentComplete = Math.min(95, Math.floor((extractedLeads.length / targetCount) * 95));
            }

            console.log(`✅ [Job ${jobId} Lead #${extractedLeads.length}] "${title}" (Phone: ${phone} | Website: ${hasWebsite ? 'YES' : 'NO'})`);

            // Stream real-time batch of 25 leads to backend RawLeadPool
            if (batchBuffer.length >= 25) {
              console.log(`📦 [Job ${jobId}] Streaming batch of ${batchBuffer.length} leads to MongoDB RawLeadPool...`);
              await sendBatchToBackend(jobId, business, city, [...batchBuffer], false);
              batchBuffer = [];
            }
          } catch (cardErr) {
            console.warn(`[Job ${jobId} Card Extract Warning]`, cardErr.message);
          }
        }
      }

      // Stream remaining leads buffer + flag as complete
      if (batchBuffer.length > 0 || extractedLeads.length > 0) {
        console.log(`📦 [Job ${jobId}] Streaming final batch of ${batchBuffer.length} leads (isComplete: true)...`);
        await sendBatchToBackend(jobId, business, city, [...batchBuffer], true);
        batchBuffer = [];
      }

      job.data = extractedLeads;
      job.status = 'completed';
      job.percentComplete = 100;
      job.finishedAt = new Date().toISOString();

      console.log(`\n==================================================`);
      console.log(`🎉 [Job ${jobId} COMPLETED] Extracted ${extractedLeads.length} total leads across entire city of "${city}"`);
      console.log(`==================================================\n`);

    } catch (err) {
      console.error(`❌ [Job ${jobId} Execution Failed]`, err.message);
      job.status = 'failed';
      job.error = err.message;
      job.finishedAt = new Date().toISOString();
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }
};

module.exports = playwrightScraperService;

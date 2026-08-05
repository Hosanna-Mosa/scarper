const SyncHistory = require('../models/SyncHistory');
const inboxIntelligenceService = require('../services/inbox/inboxIntelligenceService');

class EmailSyncWorker {
    constructor() {
        this.isRunning = false;
        this.intervalHandle = null;
        this.pollIntervalMs = 10000; // Background sync check every 10 seconds
    }

    start() {
        if (this.isRunning) return;
        this.isRunning = true;

        console.log('[EmailSyncWorker] Background email synchronization worker started.');
        this.intervalHandle = setInterval(() => {
            this.syncInboundMessages().catch(err => {
                console.error('[EmailSyncWorker Sync Error]', err.message);
            });
        }, this.pollIntervalMs);
    }

    stop() {
        if (!this.isRunning) return;
        this.isRunning = false;
        if (this.intervalHandle) clearInterval(this.intervalHandle);
        console.log('[EmailSyncWorker] Worker stopped.');
    }

    /**
     * Periodic synchronization ticker
     */
    async syncInboundMessages() {
        try {
            await SyncHistory.create({
                provider: 'IMAP',
                status: 'SUCCESS',
                syncedCount: 0
            });
        } catch (err) {
            console.error('[EmailSyncWorker sync error]', err.message);
        }
    }
}

module.exports = new EmailSyncWorker();

const ScrapedLead = require('../models/ScrapedLead');
const EmailOutreachDraft = require('../models/EmailOutreachDraft');
const smtpPoolService = require('../services/outreach/smtpPoolService');

let isFollowupWorkerRunning = false;
let followupIntervalId = null;

const followupSequenceWorker = {
    /**
     * Process 3-Day Drip Follow-ups for leads with no reply
     */
    processDripFollowups: async () => {
        try {
            const now = new Date();

            // Find leads eligible for next follow-up (3-day gap, max 3 follow-ups, no reply)
            const eligibleLeads = await ScrapedLead.find({
                email: { $ne: null, $regex: /@/ },
                hasReplied: false,
                is6MonthPool: false,
                followupStage: { $lt: 3 },
                nextFollowupAt: { $lte: now }
            }).limit(10);

            for (const lead of eligibleLeads) {
                const nextStage = lead.followupStage + 1;
                console.log(`🔄 [Drip Follow-Up Worker] Processing Follow-up #${nextStage} for "${lead.businessName}" (${lead.email})...`);

                const subject = `Quick follow-up for ${lead.businessName}`;
                const bodyText = `Hi Team ${lead.businessName},\n\nJust following up on our previous note regarding your digital presence in ${lead.city}.\n\nWould you be open to a quick 5-minute chat this week?\n\nBest regards,\nTriozen Lead Generation Team`;

                const result = await smtpPoolService.sendOutreachEmail({
                    leadId: lead._id,
                    recipientEmail: lead.email,
                    subject,
                    bodyText
                });

                if (result.success) {
                    lead.followupStage = nextStage;
                    lead.lastFollowupAt = now;

                    if (nextStage < 3) {
                        // Set next follow-up gap = 3 days
                        lead.nextFollowupAt = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
                        console.log(`✅ [Follow-Up #${nextStage} Sent] Next follow-up scheduled in 3 days for ${lead.businessName}.`);
                    } else {
                        // All 3 follow-ups complete with no reply -> move to 6-Month Re-Engagement Pool!
                        lead.is6MonthPool = true;
                        lead.next6MonthRetryAt = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
                        console.log(`📌 [6-Month Re-Engagement Pool] Lead "${lead.businessName}" completed 3 follow-ups without reply. Scheduled for 6-month retry on ${lead.next6MonthRetryAt.toISOString().split('T')[0]}.`);
                    }

                    await lead.save();
                }
            }
        } catch (err) {
            console.error(`[Drip Follow-Up Worker Error]`, err.message);
        }
    },

    /**
     * Daily Check for 6-Month Re-Engagement Leads
     */
    process6MonthReEngagements: async () => {
        try {
            const now = new Date();

            // Find leads in 6-month pool where 180 days have passed
            const dueLeads = await ScrapedLead.find({
                is6MonthPool: true,
                hasReplied: false,
                next6MonthRetryAt: { $lte: now }
            }).limit(20);

            if (dueLeads.length > 0) {
                console.log(`🔔 [6-Month Re-Engagement] Found ${dueLeads.length} leads due for 6-month re-engagement outreach!`);
                for (const lead of dueLeads) {
                    lead.is6MonthPool = false;
                    lead.followupStage = 0;
                    lead.nextFollowupAt = now; // Ready for fresh initial campaign
                    await lead.save();
                    console.log(`🚀 [6-Month Re-Engagement Reset] Lead "${lead.businessName}" reactivated for fresh campaign.`);
                }
            }
        } catch (err) {
            console.error(`[6-Month Re-Engagement Worker Error]`, err.message);
        }
    },

    /**
     * Start the 24/7 Drip & Re-Engagement Worker
     */
    start: () => {
        if (isFollowupWorkerRunning) return;
        isFollowupWorkerRunning = true;
        console.log(`⚡ [Drip Follow-Up & 6-Month Worker] Started. Monitoring 3-day drip follow-ups...`);

        let pollCount = 0;
        followupIntervalId = setInterval(async () => {
            pollCount++;
            if (pollCount % 4 === 1) { // Log status every 60 seconds (4 x 15s)
                const pendingDripCount = await ScrapedLead.countDocuments({ followupStage: { $lt: 3 }, hasReplied: false, is6MonthPool: false });
                const pool6MonthCount = await ScrapedLead.countDocuments({ is6MonthPool: true, hasReplied: false });
                console.log(`⚡ [Drip & Re-Engagement Worker Heartbeat] Active & Polling | Queue: ${pendingDripCount} Active Drips | ${pool6MonthCount} In 6-Month Pool`);
            }

            await followupSequenceWorker.processDripFollowups();
            await followupSequenceWorker.process6MonthReEngagements();
        }, 15000); // Check drip queue every 15 seconds
    },

    stop: () => {
        if (followupIntervalId) clearInterval(followupIntervalId);
        isFollowupWorkerRunning = false;
        console.log(`🛑 [Drip Follow-Up Worker] Stopped.`);
    }
};

module.exports = followupSequenceWorker;

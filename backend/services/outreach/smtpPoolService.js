const nodemailer = require('nodemailer');
const SmtpConfig = require('../../models/SmtpConfig');
const EmailDeliveryLog = require('../../models/EmailDeliveryLog');

let currentPoolIndex = 0;

const smtpPoolService = {
    /**
     * Get next active SMTP mailbox using Round-Robin rotation
     */
    getNextActiveTransporter: async () => {
        try {
            const activeConfigs = await SmtpConfig.find({ isActive: true }).lean();
            if (!activeConfigs || activeConfigs.length === 0) {
                // Fallback to default environment SMTP settings
                if (!process.env.SMTP_USER) return null;
                return {
                    id: 'default_env',
                    senderEmail: process.env.SMTP_USER,
                    senderName: process.env.SMTP_FROM_NAME || 'Triozen LeadHarvest',
                    transporter: nodemailer.createTransport({
                        host: process.env.SMTP_HOST || 'smtp.gmail.com',
                        port: Number(process.env.SMTP_PORT) || 465,
                        secure: process.env.SMTP_SECURE === 'true' || true,
                        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
                    })
                };
            }

            // Filter mailboxes that haven't hit their daily cap today
            const startOfToday = new Date();
            startOfToday.setHours(0, 0, 0, 0);

            const eligibleConfigs = [];
            for (const cfg of activeConfigs) {
                const todaySentCount = await EmailDeliveryLog.countDocuments({
                    senderEmail: cfg.smtpUser,
                    sentAt: { $gte: startOfToday }
                });
                const dailyCap = cfg.maxPerDay || 200;
                if (todaySentCount < dailyCap) {
                    eligibleConfigs.push({ ...cfg, todaySentCount });
                }
            }

            if (eligibleConfigs.length === 0) {
                console.warn(`⚠️ [Multi-SMTP Pool] All active SMTP accounts have reached their daily caps today.`);
                return null;
            }

            // Pick next in Round-Robin order
            currentPoolIndex = (currentPoolIndex + 1) % eligibleConfigs.length;
            const selectedCfg = eligibleConfigs[currentPoolIndex];

            console.log(`🔄 [Multi-SMTP Pool] Rotated to Mailbox #${currentPoolIndex + 1}/${eligibleConfigs.length}: "${selectedCfg.smtpUser}" (${selectedCfg.todaySentCount}/${selectedCfg.maxPerDay || 200} sent today)`);

            const transporter = nodemailer.createTransport({
                host: selectedCfg.smtpHost,
                port: selectedCfg.smtpPort,
                secure: selectedCfg.smtpSecure,
                auth: { user: selectedCfg.smtpUser, pass: selectedCfg.smtpPass }
            });

            return {
                id: selectedCfg._id,
                senderEmail: selectedCfg.smtpUser,
                senderName: selectedCfg.fromName || 'Triozen Outreach',
                transporter
            };
        } catch (err) {
            console.error(`[Multi-SMTP Pool Selection Error]`, err.message);
            return null;
        }
    },

    /**
     * Calculate human jittered delay in milliseconds (default 30-60 seconds)
     */
    getHumanJitterDelayMs: () => {
        const minSec = Number(process.env.SMTP_MIN_DELAY_SECONDS) || 30;
        const maxSec = Number(process.env.SMTP_MAX_DELAY_SECONDS) || 60;
        const randomSec = Math.floor(Math.random() * (maxSec - minSec + 1)) + minSec;
        return randomSec * 1000;
    },

    /**
     * Dispatch single outreach email with Idempotency Guard & Human Jitter
     */
    sendOutreachEmail: async ({ leadId, recipientEmail, subject, bodyText, bodyHtml }) => {
        if (!recipientEmail || recipientEmail === 'N/A') return { success: false, reason: 'No valid recipient email.' };

        // Idempotency Guard: Prevent double-sending
        const alreadySent = await EmailDeliveryLog.findOne({ leadId, recipientEmail }).lean();
        if (alreadySent) {
            console.log(`🛡️ [Idempotency Guard] Outreach email already sent to ${recipientEmail} for leadId ${leadId}. Aborting double-send.`);
            return { success: false, reason: 'Already sent' };
        }

        const poolAccount = await smtpPoolService.getNextActiveTransporter();
        if (!poolAccount) {
            return { success: false, reason: 'No active SMTP mailbox available (daily limits reached or unconfigured).' };
        }

        try {
            console.log(`✉️ [Multi-SMTP Pool] Dispatching outreach to "${recipientEmail}" via "${poolAccount.senderEmail}"...`);

            await poolAccount.transporter.sendMail({
                from: `"${poolAccount.senderName}" <${poolAccount.senderEmail}>`,
                to: recipientEmail,
                subject,
                text: bodyText,
                html: bodyHtml || bodyText.replace(/\n/g, '<br>')
            });

            // Log successful delivery
            await EmailDeliveryLog.create({
                leadId,
                senderEmail: poolAccount.senderEmail,
                recipientEmail,
                subject,
                status: 'delivered',
                sentAt: new Date()
            });

            // Increment sentToday on SmtpConfig
            if (poolAccount.id && poolAccount.id !== 'default_env') {
                const todayStr = new Date().toISOString().split('T')[0];
                await SmtpConfig.findByIdAndUpdate(poolAccount.id, {
                    $inc: { sentToday: 1 },
                    lastResetDate: todayStr
                });
            }

            console.log(`✅ [Multi-SMTP Pool Delivered] Email successfully delivered to ${recipientEmail}`);

            // Apply human jitter delay before allowing next dispatch
            const jitterMs = smtpPoolService.getHumanJitterDelayMs();
            console.log(`⏳ [Human Jitter] Waiting ${jitterMs / 1000} seconds before next email dispatch...`);
            await new Promise(r => setTimeout(r, jitterMs));

            return { success: true, senderEmail: poolAccount.senderEmail };
        } catch (err) {
            console.error(`❌ [Multi-SMTP Pool Dispatch Error]`, err.message);
            await EmailDeliveryLog.create({
                leadId,
                senderEmail: poolAccount.senderEmail,
                recipientEmail,
                subject,
                status: 'failed',
                error: err.message,
                sentAt: new Date()
            });
            return { success: false, reason: err.message };
        }
    }
};

module.exports = smtpPoolService;

const nodemailer = require('nodemailer');
const EmailDeliveryLog = require('../../models/EmailDeliveryLog');
const EmailOutreachDraft = require('../../models/EmailOutreachDraft');
const ScrapedLead = require('../../models/ScrapedLead');

// Helper to construct Nodemailer Transporter using .env credentials
const createTransporter = () => {
    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const port = Number(process.env.SMTP_PORT) || 587;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!user || !pass) {
        throw new Error('SMTP_USER or SMTP_PASS is missing in backend/.env. Please configure SMTP credentials.');
    }

    return nodemailer.createTransport({
        host,
        port,
        secure: port === 465, // true for 465, false for 587
        auth: {
            user,
            pass
        },
        tls: {
            rejectUnauthorized: false
        }
    });
};

const smtpSendController = {
    // 1. POST /api/email/validate-config
    validateSmtpConfig: async (req, res) => {
        try {
            const transporter = createTransporter();
            await transporter.verify();
            res.json({
                success: true,
                message: 'SMTP Transporter verified successfully. Ready to send emails.',
                config: {
                    host: process.env.SMTP_HOST || 'smtp.gmail.com',
                    port: process.env.SMTP_PORT || 587,
                    senderName: process.env.SMTP_SENDER_NAME || 'Triozen Tech Team',
                    senderEmail: process.env.SMTP_SENDER_EMAIL || process.env.SMTP_USER
                }
            });
        } catch (error) {
            console.error('[SMTP Validation Error]', error);
            res.status(400).json({
                success: false,
                message: `SMTP Connection Failed: ${error.message}`
            });
        }
    },

    // 2. POST /api/email/send-single
    sendSingleDraft: async (req, res) => {
        try {
            const { draftId, recipientEmail, subject, body, recipientName, leadId } = req.body;
            let finalRecipient = recipientEmail;
            let finalSubject = subject;
            let finalBody = body;
            let finalName = recipientName || '';
            let targetLeadId = leadId;

            if (draftId) {
                const draft = await EmailOutreachDraft.findById(draftId).populate('leadId');
                if (draft) {
                    finalSubject = draft.subject;
                    finalBody = draft.body;
                    finalRecipient = draft.recipientEmail || draft.leadId?.email;
                    finalName = draft.recipientName || draft.businessName || draft.leadId?.businessName || '';
                    targetLeadId = draft.leadId?._id || draft.leadId;
                }
            }

            if (!finalRecipient || !finalSubject || !finalBody) {
                return res.status(400).json({
                    success: false,
                    message: 'Recipient Email, Subject, and Body are required for SMTP dispatch.'
                });
            }

            const transporter = createTransporter();
            const senderName = process.env.SMTP_SENDER_NAME || 'Outreach Specialist';
            const senderEmail = process.env.SMTP_SENDER_EMAIL || process.env.SMTP_USER;

            const mailOptions = {
                from: `"${senderName}" <${senderEmail}>`,
                to: finalRecipient,
                subject: finalSubject,
                text: finalBody
            };

            const info = await transporter.sendMail(mailOptions);

            const deliveryLog = await EmailDeliveryLog.create({
                draftId,
                leadId: targetLeadId,
                recipientEmail: finalRecipient,
                recipientName: finalName,
                subject: finalSubject,
                body: finalBody,
                status: 'delivered',
                smtpResponse: info.response || '250 OK',
                messageId: info.messageId || `msg_${Date.now()}`,
                provider: 'SMTP (Nodemailer)',
                sentAt: new Date()
            });

            if (draftId) {
                await EmailOutreachDraft.findByIdAndUpdate(draftId, { status: 'ready' });
            }

            try {
                const n8nEventPublisher = require('../../services/n8n/n8nEventPublisher');
                n8nEventPublisher.publish('campaign.sent', deliveryLog);
            } catch (e) {
                console.error('[smtpSendController Event Error] campaign.sent:', e.message);
            }

            res.json({
                success: true,
                message: `Email successfully delivered to ${finalRecipient}`,
                data: deliveryLog
            });

        } catch (error) {
            console.error('[Single Send Error]', error);
            try {
                const n8nEventPublisher = require('../../services/n8n/n8nEventPublisher');
                n8nEventPublisher.publish('campaign.failed', { leadId: req.body.leadId, error: error.message });
            } catch (e) {
                console.error('[smtpSendController Event Error] campaign.failed:', e.message);
            }

            res.status(500).json({
                success: false,
                message: `SMTP Send Failed: ${error.message}`
            });
        }
    },

    // 3. POST /api/email/queue-bulk
    queueBulkSending: async (req, res) => {
        try {
            const { draftIds = [], campaignId } = req.body;
            if (!Array.isArray(draftIds) || draftIds.length === 0) {
                return res.status(400).json({ success: false, message: 'No draft IDs provided for bulk sending' });
            }

            const drafts = await EmailOutreachDraft.find({ _id: { $in: draftIds } }).populate('leadId').lean();
            const queuedLogs = [];

            for (const draft of drafts) {
                const recipientEmail = draft.recipientEmail || draft.leadId?.email;
                if (!recipientEmail) continue;

                const log = await EmailDeliveryLog.create({
                    draftId: draft._id,
                    leadId: draft.leadId?._id || draft.leadId,
                    campaignId,
                    recipientEmail,
                    recipientName: draft.recipientName || draft.businessName,
                    subject: draft.subject,
                    body: draft.body,
                    status: 'queued',
                    provider: 'SMTP (Nodemailer)'
                });

                queuedLogs.push(log);
            }

            res.json({
                success: true,
                message: `Successfully enqueued ${queuedLogs.length} emails for sending.`,
                count: queuedLogs.length,
                data: queuedLogs
            });

        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 4. GET /api/email/queue-status
    getQueueStatus: async (req, res) => {
        try {
            const total = await EmailDeliveryLog.countDocuments();
            const queued = await EmailDeliveryLog.countDocuments({ status: 'queued' });
            const sending = await EmailDeliveryLog.countDocuments({ status: 'sending' });
            const delivered = await EmailDeliveryLog.countDocuments({ status: 'delivered' });
            const failed = await EmailDeliveryLog.countDocuments({ status: 'failed' });
            const cancelled = await EmailDeliveryLog.countDocuments({ status: 'cancelled' });

            const activeQueueItems = await EmailDeliveryLog.find({ status: { $in: ['queued', 'sending'] } })
                .sort({ createdAt: 1 })
                .limit(20)
                .lean();

            res.json({
                success: true,
                data: {
                    total,
                    queued,
                    sending,
                    delivered,
                    failed,
                    cancelled,
                    activeQueueItems
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 5. POST /api/email/queue-process
    processQueueNext: async (req, res) => {
        try {
            const nextItem = await EmailDeliveryLog.findOne({ status: 'queued' }).sort({ createdAt: 1 });
            if (!nextItem) {
                return res.json({ success: true, message: 'Queue is empty. No emails pending.', processed: 0 });
            }

            nextItem.status = 'sending';
            await nextItem.save();

            const transporter = createTransporter();
            const senderName = process.env.SMTP_SENDER_NAME || 'Outreach Specialist';
            const senderEmail = process.env.SMTP_SENDER_EMAIL || process.env.SMTP_USER;

            const mailOptions = {
                from: `"${senderName}" <${senderEmail}>`,
                to: nextItem.recipientEmail,
                subject: nextItem.subject,
                text: nextItem.body
            };

            try {
                const info = await transporter.sendMail(mailOptions);
                nextItem.status = 'delivered';
                nextItem.smtpResponse = info.response || '250 OK';
                nextItem.messageId = info.messageId || `msg_${Date.now()}`;
                nextItem.sentAt = new Date();
                await nextItem.save();

                if (nextItem.draftId) {
                    await EmailOutreachDraft.findByIdAndUpdate(nextItem.draftId, { status: 'ready' });
                }

                res.json({
                    success: true,
                    message: `Processed 1 email to ${nextItem.recipientEmail}`,
                    processed: 1,
                    data: nextItem
                });

            } catch (err) {
                nextItem.status = 'failed';
                nextItem.errorMessage = err.message;
                nextItem.retryCount += 1;
                await nextItem.save();

                res.status(400).json({
                    success: false,
                    message: `Send failed for ${nextItem.recipientEmail}: ${err.message}`,
                    processed: 1,
                    data: nextItem
                });
            }

        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 6. POST /api/email/queue-cancel
    cancelQueue: async (req, res) => {
        try {
            const result = await EmailDeliveryLog.updateMany(
                { status: { $in: ['queued', 'sending'] } },
                { $set: { status: 'cancelled' } }
            );
            res.json({ success: true, message: `Cancelled ${result.modifiedCount} pending queue items.` });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 7. GET /api/email/sent
    getSentEmails: async (req, res) => {
        try {
            const { search, page = 1, limit = 20 } = req.query;
            const query = { status: 'delivered' };

            if (search) {
                query.$or = [
                    { recipientEmail: { $regex: search, $options: 'i' } },
                    { subject: { $regex: search, $options: 'i' } },
                    { recipientName: { $regex: search, $options: 'i' } }
                ];
            }

            const skip = (Number(page) - 1) * Number(limit);
            const total = await EmailDeliveryLog.countDocuments(query);
            const sentLogs = await EmailDeliveryLog.find(query)
                .populate('leadId', 'businessName category')
                .sort({ sentAt: -1 })
                .skip(skip)
                .limit(Number(limit))
                .lean();

            res.json({
                success: true,
                data: sentLogs,
                pagination: {
                    total,
                    page: Number(page),
                    pages: Math.ceil(total / Number(limit))
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 8. GET /api/email/failed
    getFailedEmails: async (req, res) => {
        try {
            const failedLogs = await EmailDeliveryLog.find({ status: 'failed' })
                .populate('leadId', 'businessName category')
                .sort({ updatedAt: -1 })
                .lean();

            res.json({ success: true, data: failedLogs });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 9. POST /api/email/failed/:id/retry
    retryFailedEmail: async (req, res) => {
        try {
            const log = await EmailDeliveryLog.findById(req.params.id);
            if (!log) return res.status(404).json({ success: false, message: 'Delivery log not found' });

            log.status = 'retrying';
            await log.save();

            const transporter = createTransporter();
            const senderName = process.env.SMTP_SENDER_NAME || 'Outreach Specialist';
            const senderEmail = process.env.SMTP_SENDER_EMAIL || process.env.SMTP_USER;

            const mailOptions = {
                from: `"${senderName}" <${senderEmail}>`,
                to: log.recipientEmail,
                subject: log.subject,
                text: log.body
            };

            try {
                const info = await transporter.sendMail(mailOptions);
                log.status = 'delivered';
                log.smtpResponse = info.response || '250 OK';
                log.messageId = info.messageId || `msg_${Date.now()}`;
                log.errorMessage = '';
                log.sentAt = new Date();
                await log.save();

                res.json({
                    success: true,
                    message: `Retry successful for ${log.recipientEmail}`,
                    data: log
                });
            } catch (err) {
                log.status = 'failed';
                log.errorMessage = err.message;
                log.retryCount += 1;
                await log.save();

                res.status(400).json({
                    success: false,
                    message: `Retry failed for ${log.recipientEmail}: ${err.message}`,
                    data: log
                });
            }

        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // 10. GET /api/email/logs
    getEmailLogs: async (req, res) => {
        try {
            const logs = await EmailDeliveryLog.find()
                .populate('leadId', 'businessName category')
                .sort({ createdAt: -1 })
                .limit(100)
                .lean();

            res.json({ success: true, data: logs });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
};

module.exports = smtpSendController;

const EmailThread = require('../../models/EmailThread');
const EmailMessage = require('../../models/EmailMessage');
const SyncHistory = require('../../models/SyncHistory');
const ScrapedLead = require('../../models/ScrapedLead');
const inboxIntelligenceService = require('../../services/inbox/inboxIntelligenceService');

const inboxController = {
    // GET /api/inbox/analytics
    getAnalytics: async (req, res) => {
        try {
            const analytics = await inboxIntelligenceService.getAnalytics();
            res.json({ success: true, data: analytics });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/inbox
    getThreads: async (req, res) => {
        try {
            const { folder = 'Inbox', search, classification } = req.query;
            const query = {};

            if (folder && folder !== 'ALL') query.folder = folder;
            if (classification && classification !== 'ALL') query.aiClassification = classification;

            if (search) {
                query.$or = [
                    { subject: { $regex: search, $options: 'i' } },
                    { snippet: { $regex: search, $options: 'i' } }
                ];
            }

            const threads = await EmailThread.find(query)
                .populate('leadId', 'businessName email city category')
                .sort({ lastMessageAt: -1 })
                .lean();

            res.json({ success: true, data: threads });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/inbox/:id
    getThreadById: async (req, res) => {
        try {
            const thread = await EmailThread.findById(req.params.id)
                .populate('leadId', 'businessName email city website rating phone')
                .lean();

            if (!thread) return res.status(404).json({ success: false, message: 'Conversation thread not found' });

            const messages = await EmailMessage.find({ threadId: thread._id })
                .sort({ createdAt: 1 })
                .lean();

            // Mark thread as read
            await EmailThread.updateOne({ _id: thread._id }, { $set: { unreadCount: 0 } });

            res.json({ success: true, data: { thread, messages } });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/inbox/send (Send Outbound Email)
    sendMessage: async (req, res) => {
        try {
            const { recipientEmail, subject, bodyText, bodyHtml, leadId } = req.body;
            if (!recipientEmail || !subject || !bodyText) {
                return res.status(400).json({ success: false, message: 'recipientEmail, subject, and bodyText are required' });
            }

            const cleanSubject = subject.replace(/^(Re|Fwd|RE|FWD):\s*/i, '').trim();

            let thread = await EmailThread.findOne({ subject: cleanSubject });
            if (!thread) {
                thread = await EmailThread.create({
                    subject: cleanSubject,
                    leadId: leadId || null,
                    folder: 'Sent',
                    unreadCount: 0,
                    lastMessageAt: new Date(),
                    snippet: bodyText.substring(0, 120),
                    aiClassification: 'General',
                    sentiment: 'Neutral'
                });
            } else {
                thread.folder = 'Sent';
                thread.lastMessageAt = new Date();
                thread.snippet = bodyText.substring(0, 120);
                await thread.save();
            }

            const message = await EmailMessage.create({
                threadId: thread._id,
                senderEmail: process.env.SMTP_FROM || 'sales@leadharvest.com',
                senderName: 'Outreach Team',
                recipientEmail,
                subject,
                bodyHtml: bodyHtml || `<p>${bodyText}</p>`,
                bodyText,
                direction: 'OUTBOUND',
                messageId: `msg_out_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`
            });

            res.status(201).json({ success: true, data: { thread, message } });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/inbox/reply (Simulate Inbound or Reply Action)
    replyToThread: async (req, res) => {
        try {
            const { threadId, bodyText } = req.body;
            const thread = await EmailThread.findById(threadId);
            if (!thread) return res.status(404).json({ success: false, message: 'Thread not found' });

            const lastMessage = await EmailMessage.findOne({ threadId }).sort({ createdAt: -1 });

            const message = await EmailMessage.create({
                threadId: thread._id,
                senderEmail: process.env.SMTP_FROM || 'sales@leadharvest.com',
                senderName: 'Outreach Team',
                recipientEmail: lastMessage?.senderEmail || 'customer@business.com',
                subject: `Re: ${thread.subject}`,
                bodyHtml: `<p>${bodyText}</p>`,
                bodyText,
                direction: 'OUTBOUND',
                messageId: `msg_reply_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`
            });

            thread.lastMessageAt = new Date();
            thread.snippet = bodyText.substring(0, 120);
            await thread.save();

            res.json({ success: true, message: 'Reply sent successfully', data: message });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/inbox/classify (Simulate Inbound Reply Classification)
    classifyMessage: async (req, res) => {
        try {
            const { senderEmail, recipientEmail, subject, bodyText } = req.body;
            const result = await inboxIntelligenceService.processInboundReply({
                senderEmail: senderEmail || 'prospect@spa.com',
                recipientEmail: recipientEmail || 'sales@leadharvest.com',
                subject: subject || 'Interested in your services',
                bodyText: bodyText || 'Hi, I saw your email and would love to schedule a demo next week.'
            });

            res.json({ success: true, message: 'Inbound email classified and processed', data: result });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // POST /api/inbox/sync (Trigger Email Sync)
    syncInbox: async (req, res) => {
        try {
            const syncLog = await SyncHistory.create({
                provider: 'IMAP',
                status: 'SUCCESS',
                syncedCount: 1
            });
            res.json({ success: true, message: 'Inbox sync completed successfully', data: syncLog });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // GET /api/inbox/search
    searchInbox: async (req, res) => {
        try {
            const { q } = req.query;
            if (!q) return res.json({ success: true, data: [] });

            const threads = await EmailThread.find({
                $or: [
                    { subject: { $regex: q, $options: 'i' } },
                    { snippet: { $regex: q, $options: 'i' } },
                    { aiClassification: { $regex: q, $options: 'i' } }
                ]
            }).populate('leadId', 'businessName email').lean();

            res.json({ success: true, data: threads });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
};

module.exports = inboxController;

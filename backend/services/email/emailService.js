const nodemailer = require('nodemailer');
const Settings = require('../../models/Settings');
const EmailHistory = require('../../models/EmailHistory');
const EmailCampaign = require('../../models/EmailCampaign');
const ScrapedLead = require('../../models/ScrapedLead');
const { decrypt } = require('../../utils/encryption');

const emailService = {
    sendEmail: async ({ userId, leadId, campaignId = null, to, subject, text, html }) => {
        if (!userId) throw new Error('No user/agent provided. Emails must be sent from a user profile.');
        if (!to) throw new Error('Recipient address is required.');

        // Find agent settings (SMTP credentials)
        const settings = await Settings.findOne({ userId });
        if (!settings || !settings.smtp || !settings.smtp.host) {
            throw new Error('SMTP credentials not configured. Please set up SMTP credentials under Settings.');
        }

        const smtp = settings.smtp;

        // Decrypt password
        let decryptedPassword = '';
        if (smtp.password) {
            try {
                const parsedVal = JSON.parse(smtp.password);
                decryptedPassword = decrypt(parsedVal);
            } catch (err) {
                decryptedPassword = smtp.password; // Fallback if plain text
            }
        }

        // Configure Nodemailer transporter dynamically
        const transporter = nodemailer.createTransport({
            host: smtp.host,
            port: smtp.port,
            secure: smtp.port === 465, // True for 465, false for 587 (uses STARTTLS)
            auth: {
                user: smtp.user,
                pass: decryptedPassword
            },
            tls: {
                rejectUnauthorized: false // Avoid self-signed certificate failures
            }
        });

        // Set up email parameters
        const mailOptions = {
            from: `"${smtp.senderName || 'Agent outreach'}" <${smtp.senderEmail || smtp.user}>`,
            to,
            subject,
            text,
            html: html || text.replace(/\n/g, '<br>')
        };

        const info = await transporter.sendMail(mailOptions);
        
        // Log transaction history in database
        const historyEntry = await EmailHistory.create({
            leadId,
            campaignId,
            messageId: info.messageId,
            direction: 'Sent',
            sender: smtp.user,
            recipient: to,
            subject,
            body: text,
            status: 'Delivered'
        });

        // Increment campaign sent count if part of sequence
        if (campaignId) {
            await EmailCampaign.findByIdAndUpdate(campaignId, {
                $inc: { sentCount: 1 }
            });
        }

        // Update lead status to Contacted
        await ScrapedLead.findByIdAndUpdate(leadId, {
            emailStatus: 'Contacted'
        });

        // Create timeline activity
        try {
            const LeadActivity = require('../../models/LeadActivity');
            await LeadActivity.create({
                leadId,
                activityType: 'EmailSent',
                title: 'Outreach Email Dispatched',
                description: `Sent cold email: "${subject}" to ${to}`,
                metadata: { emailHistoryId: historyEntry._id }
            });
        } catch (e) {
            // Ignore if timeline model is not available
        }

        return historyEntry;
    }
};

module.exports = emailService;

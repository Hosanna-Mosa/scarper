const axios = require('axios');
const nodemailer = require('nodemailer');

const QWEN_AI_URL = process.env.QWEN_AI_URL || 'https://qwen2.5.triozen.tech/api/chat';

const settingsController = {
    testSmtpConnection: async (req, res) => {
        try {
            const transporter = nodemailer.createTransport({
                host: process.env.SMTP_HOST,
                port: Number(process.env.SMTP_PORT) || 587,
                secure: process.env.SMTP_SECURE === 'true',
                auth: {
                    user: process.env.SMTP_USER,
                    pass: process.env.SMTP_PASS
                }
            });

            await transporter.verify();
            res.json({
                success: true,
                message: 'SMTP Connection Verified! Credentials are valid.'
            });
        } catch (error) {
            console.error('[SMTP Test Error]', error);
            res.status(400).json({
                success: false,
                message: `SMTP Connection Failed: ${error.message}`
            });
        }
    },

    testAiConnection: async (req, res) => {
        try {
            console.log(`\n==================================================`);
            console.log(`🧪 [Settings API] Testing Qwen 2.5 AI Connection (${QWEN_AI_URL})... (Infinite Timeout Enabled)`);
            
            // timeout: 0 disables Axios timeout so it waits indefinitely for Qwen 2.5 AI response
            const response = await axios.post(QWEN_AI_URL, { prompt: "Respond with 'PONG' for connection verification test." }, { timeout: 0 });
            const responseText = response.data?.answer || 'Connected';
            console.log(`✨ [Settings API SUCCESS] Qwen 2.5 AI connection verified! Response: "${responseText.trim()}"`);
            console.log(`==================================================\n`);

            res.json({
                success: true,
                message: `Qwen 2.5 AI Connection Verified! Custom Model active. Response: "${responseText.trim()}"`
            });
        } catch (error) {
            console.error('❌ [Settings API AI Connection Failed]', error.message);
            console.log(`==================================================\n`);
            res.status(400).json({
                success: false,
                message: `Qwen 2.5 AI Connection Failed: ${error.message}`
            });
        }
    },
    getSmtpPool: async (req, res) => {
        try {
            const SmtpConfig = require('../models/SmtpConfig');
            const accounts = await SmtpConfig.find().sort({ createdAt: -1 });
            res.json({ success: true, count: accounts.length, data: accounts });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    addSmtpAccount: async (req, res) => {
        try {
            const SmtpConfig = require('../models/SmtpConfig');
            const { fromName, smtpUser, smtpPass, smtpHost, smtpPort, smtpSecure, maxPerDay } = req.body;

            if (!smtpUser || !smtpPass) {
                return res.status(400).json({ success: false, message: 'SMTP Username and Password are required.' });
            }

            // Verify connection before saving
            const transporter = nodemailer.createTransport({
                host: smtpHost || 'smtp.gmail.com',
                port: Number(smtpPort) || 465,
                secure: smtpSecure !== undefined ? smtpSecure : true,
                auth: { user: smtpUser, pass: smtpPass }
            });

            await transporter.verify();

            const account = await SmtpConfig.create({
                fromName: fromName || 'Triozen Outreach',
                smtpUser: smtpUser.trim(),
                smtpPass,
                smtpHost: smtpHost || 'smtp.gmail.com',
                smtpPort: Number(smtpPort) || 465,
                smtpSecure: smtpSecure !== undefined ? smtpSecure : true,
                maxPerDay: Number(maxPerDay) || 200,
                isActive: true
            });

            res.json({
                success: true,
                message: `SMTP Mailbox "${smtpUser}" verified and added to multi-SMTP pool!`,
                data: account
            });
        } catch (error) {
            console.error('[Add SMTP Account Error]', error.message);
            res.status(400).json({
                success: false,
                message: `SMTP Connection Verification Failed: ${error.message}`
            });
        }
    },

    deleteSmtpAccount: async (req, res) => {
        try {
            const SmtpConfig = require('../models/SmtpConfig');
            await SmtpConfig.findByIdAndDelete(req.params.id);
            res.json({ success: true, message: 'SMTP Account removed from pool.' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    toggleSmtpAccount: async (req, res) => {
        try {
            const SmtpConfig = require('../models/SmtpConfig');
            const account = await SmtpConfig.findById(req.params.id);
            if (!account) return res.status(404).json({ success: false, message: 'Account not found.' });

            account.isActive = !account.isActive;
            await account.save();

            res.json({
                success: true,
                message: `Mailbox "${account.smtpUser}" is now ${account.isActive ? 'Active' : 'Paused'}.`,
                data: account
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
};

module.exports = settingsController;

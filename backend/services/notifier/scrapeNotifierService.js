const nodemailer = require('nodemailer');

const scrapeNotifierService = {
    sendScrapeCompletionEmail: async ({ jobId, business, city, totalLeads, phoneCount, websiteCount, durationMinutes }) => {
        try {
            const adminEmail = process.env.ADMIN_NOTIFIER_EMAIL || process.env.SMTP_USER || 'hosanna@triozen.tech';
            
            const transporter = nodemailer.createTransport({
                host: process.env.SMTP_HOST || 'smtp.gmail.com',
                port: Number(process.env.SMTP_PORT) || 465,
                secure: process.env.SMTP_SECURE === 'true' || true,
                auth: {
                    user: process.env.SMTP_USER,
                    pass: process.env.SMTP_PASS
                }
            });

            const htmlBody = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; rounded: 12px;">
                <h2 style="color: #4f46e5; margin-top: 0;">🎉 City Scrape Mission Completed!</h2>
                <p style="font-size: 14px; color: #374151;">Your background Playwright Google Maps scraper has finished scanning the target city.</p>
                
                <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
                    <p style="margin: 5px 0;"><strong>Mission Job ID:</strong> <code style="color: #4f46e5;">${jobId}</code></p>
                    <p style="margin: 5px 0;"><strong>Category / Business:</strong> ${business}</p>
                    <p style="margin: 5px 0;"><strong>Target City:</strong> ${city}</p>
                    <p style="margin: 5px 0;"><strong>Total Raw Leads Harvested:</strong> <span style="font-size: 16px; font-weight: bold; color: #059669;">${totalLeads}</span></p>
                    <p style="margin: 5px 0;"><strong>Leads With Phone Numbers:</strong> ${phoneCount || 'N/A'}</p>
                    <p style="margin: 5px 0;"><strong>Leads With Websites:</strong> ${websiteCount || 'N/A'}</p>
                </div>

                <p style="font-size: 13px; color: #6b7280;">All harvested leads are safely stored in your database <strong>RawLeadPool</strong>. Your 24/7 background worker is processing them through the 7-module prospecting pipeline.</p>
                <div style="text-align: center; margin-top: 25px;">
                    <a href="${process.env.FRONTEND_URL || 'http://localhost:8080'}/lead-discovery/search" style="background-color: #4f46e5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 13px;">View Leads in CRM Dashboard</a>
                </div>
            </div>
            `;

            console.log(`📧 [Admin Notifier] Sending scrape completion email for Job ${jobId} to ${adminEmail}...`);
            await transporter.sendMail({
                from: `"LeadHarvest Scraper Bot" <${process.env.SMTP_USER}>`,
                to: adminEmail,
                subject: `🎉 Google Maps Scrape Completed: ${business} in ${city} (${totalLeads} Leads Saved)`,
                html: htmlBody
            });

            console.log(`✅ [Admin Notifier] Completion email sent successfully to ${adminEmail}`);
        } catch (error) {
            console.warn(`⚠️ [Admin Notifier Error] Failed to send completion email: ${error.message}`);
        }
    }
};

module.exports = scrapeNotifierService;

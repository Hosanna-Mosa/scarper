const LeadActivity = require('../../models/LeadActivity');
const Notification = require('../../models/Notification');

const timelineController = {
    getTimeline: async (req, res) => {
        try {
            const { id } = req.params; // Lead ID
            const activities = await LeadActivity.find({ leadId: id }).sort({ createdAt: -1 });
            res.json({ success: true, data: activities });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    getNotifications: async (req, res) => {
        try {
            const userId = req.user._id;
            const notifications = await Notification.find({ userId }).sort({ createdAt: -1 });
            res.json({ success: true, data: notifications });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    markNotificationsRead: async (req, res) => {
        try {
            const userId = req.user._id;
            await Notification.updateMany({ userId, isRead: false }, { isRead: true });
            res.json({ success: true, message: 'All notifications marked as read' });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    }
};

module.exports = timelineController;

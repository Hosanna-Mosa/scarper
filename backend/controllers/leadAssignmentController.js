const ScrapedLead = require('../models/ScrapedLead');
const User = require('../models/User');
const LeadBatch = require('../models/LeadBatch');
const ScrapeJob = require('../models/ScrapeJob');

const leadAssignmentController = {
    // List all agents
    getAgents: async (req, res) => {
        try {
            const agents = await User.find({ role: 'agent' }).select('-password');
            res.json({ success: true, data: agents });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // Assign leads (Bulk or Single)
    assignLeads: async (req, res) => {
        try {
            const { leadIds, agentId } = req.body;

            if (!leadIds || !Array.isArray(leadIds) || leadIds.length === 0) {
                return res.status(400).json({ success: false, message: 'No leads selected' });
            }

            if (!agentId) {
                return res.status(400).json({ success: false, message: 'No agent selected' });
            }

            // Check if agent exists
            const agent = await User.findById(agentId);
            if (!agent || agent.role !== 'agent') {
                return res.status(404).json({ success: false, message: 'Agent not found' });
            }

            // Get unique mission names from the leads being assigned
            const leadData = await ScrapedLead.find({ _id: { $in: leadIds } }).select('jobId');
            const uniqueJobIds = [...new Set(leadData.map(l => l.jobId))];
            const jobs = await ScrapeJob.find({ jobId: { $in: uniqueJobIds } }).select('name');
            const missionNames = jobs.map(j => j.name || 'Untitled Mission');

            // Determine batch number
            const previousBatchesCount = await LeadBatch.countDocuments({ agentId });
            const batchName = `Batch ${previousBatchesCount + 1}`;

            // Create the batch
            const newBatch = await LeadBatch.create({
                batchName,
                agentId,
                leadCount: leadIds.length,
                missionNames: [...new Set(missionNames)]
            });

            // Update leads with assignment and batch reference
            await ScrapedLead.updateMany(
                { _id: { $in: leadIds } },
                { 
                    assignedTo: agentId,
                    batchId: newBatch._id,
                    status: 'New'
                }
            );

            res.json({ 
                success: true, 
                message: `Successfully assigned ${leadIds.length} leads to ${agent.email} as ${batchName}`,
                data: newBatch
            });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // Update Lead Status & Reminders
    updateLeadWork: async (req, res) => {
        try {
            const { id } = req.params;
            const { status, notes, reminder } = req.body;

            const lead = await ScrapedLead.findById(id);
            if (!lead) return res.status(404).json({ success: false, message: 'Lead not found' });

            const updates = {};
            if (status) {
                updates.status = status;
                if (status === 'Interested') {
                    updates.isInterestedSeenByAdmin = false;
                }
                if (status === 'Follow-up') {
                    updates.isFollowUpSeen = false;
                }
            }
            if (notes) updates.notes = notes;
            if (status !== 'New') updates.lastCalledAt = new Date();

            if (reminder && reminder.time) {
                // Add new reminder to array
                await ScrapedLead.findByIdAndUpdate(id, {
                    $push: { reminders: { time: reminder.time, note: reminder.note || 'Follow up' } },
                    $set: updates
                });
            } else {
                await ScrapedLead.findByIdAndUpdate(id, { $set: updates });
            }

            // Efficiency Tracking: Check if this lead belongs to a batch and if that batch is now complete
            if (lead.batchId) {
                const remainingNewLeads = await ScrapedLead.countDocuments({ 
                    batchId: lead.batchId, 
                    status: 'New' 
                });
                
                if (remainingNewLeads === 0) {
                    await LeadBatch.findByIdAndUpdate(lead.batchId, {
                        isCompleted: true,
                        completedAt: new Date()
                    });
                }
            }

            res.json({ success: true, message: 'Lead updated successfully' });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // Get reminders for current user
    getMyReminders: async (req, res) => {
        try {
            const userId = req.user._id;
            const isAdmin = req.user.role === 'admin';
            
            let query = {};
            if (isAdmin) {
                query = {
                    $or: [
                        { 'reminders.isCompleted': false },
                        { status: 'Interested' },
                        { status: 'Follow-up' }
                    ]
                };
            } else {
                query = {
                    assignedTo: userId,
                    $or: [
                        { 'reminders.isCompleted': false },
                        { status: 'Follow-up' }
                    ]
                };
            }

            const leads = await ScrapedLead.find(query).select('businessName phone reminders status updatedAt notes');

            const allReminders = [];
            let unseenCount = 0;

            leads.forEach(lead => {
                // Check for unseen reminders
                const hasUnseen = lead.reminders?.some(r => !r.isCompleted && !r.isSeen);
                if (hasUnseen) {
                    const count = lead.reminders.filter(r => !r.isCompleted && !r.isSeen).length;
                    unseenCount += count;
                }

                // If Admin, also check if an 'Interested' status lead has been seen (using a virtual or notes check? No, let's add isSeen to the lead itself or just reminders)
                // Actually, let's keep it simple: if it's 'Interested' and no reminder yet, we count it as 1 unseen for admin if we add a global 'isSeen' to Lead?
                // Or maybe just use the reminders array for all follow-up tracking.
                
                if (lead.reminders && lead.reminders.length > 0) {
                    lead.reminders.forEach(rem => {
                        if (!rem.isCompleted) {
                            allReminders.push({
                                leadId: lead._id,
                                businessName: lead.businessName,
                                phone: lead.phone,
                                reminderId: rem._id,
                                time: rem.time,
                                note: rem.note,
                                type: 'Follow-up',
                                isSeen: rem.isSeen
                            });
                        }
                    });
                }

                if (isAdmin && lead.status === 'Interested') {
                    const alreadyIn = allReminders.some(r => r.leadId.toString() === lead._id.toString());
                    if (!alreadyIn) {
                        allReminders.push({
                            leadId: lead._id,
                            businessName: lead.businessName,
                            phone: lead.phone,
                            time: lead.updatedAt,
                            note: `Interested: ${lead.notes || 'Awaiting callback scheduling'}`,
                            type: 'Interest Call',
                            isPriority: true,
                            isSeen: lead.isInterestedSeenByAdmin
                        });
                        
                        if (!lead.isInterestedSeenByAdmin) {
                            unseenCount++;
                        }
                    }
                }

                if (lead.status === 'Follow-up') {
                    const alreadyIn = allReminders.some(r => r.leadId.toString() === lead._id.toString());
                    if (!alreadyIn) {
                        allReminders.push({
                            leadId: lead._id,
                            businessName: lead.businessName,
                            phone: lead.phone,
                            time: lead.updatedAt,
                            note: `Follow-up needed: ${lead.notes || 'No notes provided'}`,
                            type: 'Follow-up',
                            isSeen: lead.isFollowUpSeen
                        });
                        
                        if (!lead.isFollowUpSeen) {
                            unseenCount++;
                        }
                    }
                }
            });

            allReminders.sort((a, b) => new Date(a.time) - new Date(b.time));

            res.json({ success: true, data: allReminders, unseenCount });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // Mark all current reminders as seen
    markRemindersSeen: async (req, res) => {
        try {
            const userId = req.user._id;
            const isAdmin = req.user.role === 'admin';

            let query = {};
            if (isAdmin) {
                query = { 
                    $or: [
                        { 'reminders.isSeen': false },
                        { isInterestedSeenByAdmin: false }
                    ]
                };
            } else {
                query = { 
                    assignedTo: userId, 
                    'reminders.isSeen': false 
                };
            }

            // Update all matching
            if (isAdmin) {
                await ScrapedLead.updateMany(
                    query,
                    { 
                        $set: { 
                            "reminders.$[].isSeen": true,
                            isInterestedSeenByAdmin: true,
                            isFollowUpSeen: true
                        } 
                    }
                );
            } else {
                await ScrapedLead.updateMany(
                    query,
                    { 
                        $set: { 
                            "reminders.$[].isSeen": true,
                            isFollowUpSeen: true
                        } 
                    }
                );
            }

            res.json({ success: true, message: 'All reminders marked as seen' });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // Get lead assignment stats breakdown
    getLeadStats: async (req, res) => {
        try {
            const totalLeads = await ScrapedLead.countDocuments();
            const assignedLeads = await ScrapedLead.countDocuments({ assignedTo: { $ne: null } });
            const unassignedLeads = totalLeads - assignedLeads;

            // Status breakdown
            const statusCounts = await ScrapedLead.aggregate([
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ]);

            // Per-agent breakdown
            const agentBreakdown = await ScrapedLead.aggregate([
                { $match: { assignedTo: { $ne: null } } },
                { $group: { _id: '$assignedTo', count: { $sum: 1 } } }
            ]);

            // Populate agent emails
            const agents = await User.find({ 
                _id: { $in: agentBreakdown.map(a => a._id) } 
            }).select('email');

            const agentMap = {};
            agents.forEach(a => { agentMap[a._id.toString()] = a.email; });

            const perAgent = agentBreakdown.map(a => ({
                agentId: a._id,
                email: agentMap[a._id.toString()] || 'Unknown',
                assignedCount: a.count
            }));

            res.json({
                success: true,
                data: {
                    totalLeads,
                    assignedLeads,
                    unassignedLeads,
                    statusBreakdown: statusCounts.reduce((acc, s) => {
                        acc[s._id || 'New'] = s.count;
                        return acc;
                    }, {}),
                    perAgent
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },

    // Get all batches for a specific agent
    getAgentBatches: async (req, res) => {
        try {
            const { agentId } = req.params;
            
            // SECURITY: If agent, they can only see their own batches
            if (req.user.role === 'agent' && agentId !== req.user._id.toString()) {
                return res.status(403).json({ success: false, message: 'Access denied' });
            }

            const batches = await LeadBatch.find({ agentId }).sort({ createdAt: -1 }).lean();

            // For each batch, get performance stats
            const enrichedBatches = await Promise.all(batches.map(async (batch) => {
                const leads = await ScrapedLead.find({ batchId: batch._id }).select('status');
                const statusStats = leads.reduce((acc, lead) => {
                    acc[lead.status] = (acc[lead.status] || 0) + 1;
                    return acc;
                }, {});

                return {
                    ...batch,
                    stats: statusStats
                };
            }));

            res.json({ success: true, data: enrichedBatches });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    }
};

module.exports = leadAssignmentController;

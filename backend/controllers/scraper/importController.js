const ScrapedLead = require('../../models/ScrapedLead');

const importController = {
  // @desc    Import selected leads to CRM
  // @route   POST /api/scraper/import
  importLeads: async (req, res) => {
    const { leadIds, mergeStrategy = 'skip' } = req.body;

    if (!leadIds || !Array.isArray(leadIds)) {
      return res.status(400).json({ success: false, message: 'leadIds must be an array of strings' });
    }

    let imported = 0;
    let skipped = 0;
    let duplicates = 0;
    let failed = 0;

    try {
      for (const id of leadIds) {
        try {
          const lead = await ScrapedLead.findById(id);
          if (!lead) {
            failed++;
            continue;
          }

          // If it is already imported, we count it as skipped/already imported
          if (lead.isImported) {
            skipped++;
            continue;
          }

          // Search for existing imported duplicates using Phone, Website, Email, or Business Name + Address
          const duplicateQuery = {
            isImported: true,
            _id: { $ne: id }, // Exclude self
            $or: []
          };

          if (lead.phone) {
            duplicateQuery.$or.push({ phone: lead.phone });
          }
          if (lead.email) {
            duplicateQuery.$or.push({ email: lead.email });
          }
          if (lead.website) {
            duplicateQuery.$or.push({ website: lead.website });
          }
          if (lead.businessName && lead.address) {
            duplicateQuery.$or.push({
              businessName: { $regex: new RegExp('^' + lead.businessName.trim() + '$', 'i') },
              address: { $regex: new RegExp('^' + lead.address.trim() + '$', 'i') }
            });
          }

          let duplicateRecord = null;
          if (duplicateQuery.$or.length > 0) {
            duplicateRecord = await ScrapedLead.findOne(duplicateQuery);
          }

          if (duplicateRecord) {
            duplicates++;
            if (mergeStrategy === 'merge') {
              // Merge missing fields from lead into duplicateRecord
              let modified = false;
              
              const fieldsToMerge = ['phone', 'email', 'website', 'address', 'city', 'state', 'postalCode', 'category', 'rating'];
              fieldsToMerge.forEach(field => {
                if (!duplicateRecord[field] && lead[field]) {
                  duplicateRecord[field] = lead[field];
                  modified = true;
                }
              });

              if (modified) {
                await duplicateRecord.save();
              }
              // Once merged, delete the raw duplicate lead to keep DB clean
              await ScrapedLead.findByIdAndDelete(id);
              imported++;
            } else {
              // Skip the lead
              skipped++;
            }
          } else {
            // No duplicate, mark as imported
            lead.isImported = true;
            await lead.save();
            imported++;
          }
        } catch (err) {
          console.error(`Error importing lead ID ${id}:`, err);
          failed++;
        }
      }

      res.json({
        success: true,
        data: {
          imported,
          skipped,
          duplicates,
          failed
        }
      });
    } catch (error) {
      console.error('[Lead Import Error]', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }
};

module.exports = importController;

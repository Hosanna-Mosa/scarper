const express = require('express');
const router = express.Router();
const { 
  getProjectEnvs, 
  upsertEnv, 
  bulkUpsertEnvs, 
  bulkReplaceEnvs, 
  deleteEnv 
} = require('../controllers/envController');
const { protect } = require('../middleware/authMiddleware');

router.get('/:projectId', protect, getProjectEnvs);
router.post('/', protect, upsertEnv);
router.post('/bulk', protect, bulkUpsertEnvs);
router.put('/bulk-replace', protect, bulkReplaceEnvs);
router.delete('/:id', protect, deleteEnv);

module.exports = router;

const express = require('express');
const envController = require('../../controllers/lead/envController');
const { protect, admin } = require('../../middleware/authMiddleware');

const router = express.Router();

router.get('/:projectId', protect, envController.getProjectEnvs);
router.post('/', protect, admin, envController.upsertEnv);
router.delete('/:id', protect, admin, envController.deleteEnv);
router.post('/bulk', protect, admin, envController.bulkUpsertEnvs);
router.put('/bulk-replace', protect, admin, envController.bulkReplaceEnvs);

module.exports = router;

const express = require('express');
const { getWelcomeMessage } = require('../../controllers/dashboard/testController');

const router = express.Router();

router.get('/', getWelcomeMessage);

module.exports = router;

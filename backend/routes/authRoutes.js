const express = require('express');
const router = express.Router();
const { login, createUser, updatePassword } = require('../controllers/authController');
const { protect, admin } = require('../middleware/authMiddleware');

router.post('/login', login);
router.post('/create-user', protect, admin, createUser);
router.post('/update-password', protect, admin, updatePassword);

module.exports = router;

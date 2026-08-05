const express = require('express');
const authController = require('../../controllers/auth/authController');
const { protect, admin } = require('../../middleware/authMiddleware');
const authRateLimiter = require('../../middleware/authRateLimiter');

const router = express.Router();

router.post('/login', authRateLimiter, authController.login);
router.post('/forgot-password', authRateLimiter, authController.forgotPassword);
router.post('/reset-password', authRateLimiter, authController.resetPassword);

router.post('/create-user', protect, admin, authController.createUser);
router.post('/update-password', protect, admin, authController.updatePassword);

module.exports = router;

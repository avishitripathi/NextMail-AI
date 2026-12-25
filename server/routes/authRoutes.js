const express = require('express');
const authController = require('../controllers/authController');
const protect = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validate');
const { createAuthLimiters } = require('../middlewares/rateLimiters');
const schemas = require('../validators/schemas');

module.exports = () => {
    const router = express.Router();
    const limit = createAuthLimiters();

    router.post('/register', limit.byIp, validate(schemas.registerSchema), authController.register);
    router.post('/verify-otp', limit.byIp, validate(schemas.verifyOtpSchema), authController.verifyOtp);
    router.post('/resend-otp', limit.byIp, validate(schemas.resendOtpSchema), authController.resendOtp);
    router.post('/login', limit.byIp, validate(schemas.loginSchema), limit.login, authController.login);
    router.post('/logout', authController.logout);
    router.get('/me', protect, authController.getMe);

    return router;
};

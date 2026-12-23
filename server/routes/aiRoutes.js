const express = require('express');
const protect = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validate');
const { createGenerateLimiter } = require('../middlewares/rateLimiters');
const { generateEmailSchema } = require('../validators/schemas');
const aiController = require('../controllers/aiController');

module.exports = () => {
    const router = express.Router();

    // Generate Email
    router.post(
        '/generate-email',
        protect,
        createGenerateLimiter(),
        validate(generateEmailSchema),
        aiController.generateEmail
    );
    // Get Email History
    router.get('/history', protect, aiController.getHistory);

    return router;
};

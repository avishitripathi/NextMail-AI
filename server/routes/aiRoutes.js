const express = require('express');
const router = express.Router();
const protect = require('../middlewares/authMiddleware');
const aiController = require('../controllers/aiController');
// Generate Email
router.post('/generate-email', protect, aiController.generateEmail);
// Get Email History
router.get('/history', protect, aiController.getHistory);
module.exports = router;
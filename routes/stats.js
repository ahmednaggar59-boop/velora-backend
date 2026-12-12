const express = require('express');
const router = express.Router();
const statsController = require('../controllers/statsController');
const { protect } = require('../middleware/auth');
const { admin } = require('../middleware/admin');

// 1️⃣ إحصائيات لوحة التحكم (أدمن فقط)
router.get('/dashboard', protect, admin, statsController.getDashboardStats);

module.exports = router;
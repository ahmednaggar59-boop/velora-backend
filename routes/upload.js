const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/uploadController');
const { protect } = require('../middleware/auth');
const { admin } = require('../middleware/admin');

// 1️⃣ رفع صورة واحدة (أدمن فقط)
router.post('/', protect, admin, uploadController.uploadImage);

// 2️⃣ رفع صور متعددة (أدمن فقط)
router.post('/multiple', protect, admin, uploadController.uploadMultiple);

module.exports = router;
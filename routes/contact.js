const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');

// 1️⃣ إرسال رسالة من نموذج التواصل (عام - للكل)
router.post('/', contactController.submitContact);

module.exports = router;
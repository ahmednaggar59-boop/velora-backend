const express = require('express');
const router = express.Router();
const newsletterController = require('../controllers/newsletterController');

// 1️⃣ الاشتراك في النشرة البريدية (عام - للكل)
router.post('/subscribe', newsletterController.subscribe);

module.exports = router;
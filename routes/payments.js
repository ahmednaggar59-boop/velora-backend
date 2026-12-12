const express = require('express');
const router = express.Router();
const paymentsController = require('../controllers/paymentsController');
const { protect } = require('../middleware/auth');

// 1️⃣ إنشاء عملية دفع (يحتاج تسجيل دخول)
router.post('/create-intent', protect, paymentsController.createPaymentIntent);

// 2️⃣ Webhook لاستقبال إشعارات الدفع من Stripe
// (مهم: لازم ياخد الـ body كـ raw text عشان Stripe يتحقق منه)
router.post('/webhook', express.raw({ type: 'application/json' }), paymentsController.webhook);

module.exports = router;
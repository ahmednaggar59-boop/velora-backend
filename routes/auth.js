const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

// تحديد عدد محاولات تسجيل الدخول (أمان)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقيقة
  max: 5, // 5 محاولات فقط
  message: 'Too many login attempts, please try again after 15 minutes'
});

// 1️⃣ تسجيل حساب جديد
router.post('/register', [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone').notEmpty().withMessage('Phone is required')
], validate, authController.register);

// 2️⃣ تسجيل الدخول
router.post('/login', loginLimiter, [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required')
], validate, authController.login);

// 3️⃣ طلب استعادة كلمة المرور
router.post('/forgot-password', authController.forgotPassword);

// 4️⃣ إعادة تعيين كلمة المرور
router.post('/reset-password/:token', authController.resetPassword);

// 5️⃣ الحصول على بياناتي
router.get('/me', protect, authController.getMe);

// 6️⃣ تحديث بياناتي
router.put('/profile', protect, authController.updateProfile);

// 7️⃣ تغيير كلمة المرور
router.put('/change-password', protect, authController.changePassword);

// 8️⃣ تسجيل الخروج
router.post('/logout', authController.logout);

module.exports = router;
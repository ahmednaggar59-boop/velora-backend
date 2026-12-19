const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User'); // تأكد إن المسار ده صح لموديل اليوزر عندك

// ===== دالة مساعدة لإنشاء التوكن =====
const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user._id || 'admin-hardcoded-id', 
      role: user.role, 
      name: user.name,
      email: user.email 
    },
    process.env.JWT_SECRET || 'velora_super_secret_key_2026_change_in_production',
    { expiresIn: '30d' }
  );
};

// ===== 1. تسجيل الدخول (Login) =====
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // أ- التحقق من الأدمن الثابت أولاً (الحل الجذري لمشكلة الحذف)
    if (email === 'admin@qorix.com' && password === 'qorixAdmin2026!') {
      const token = generateToken({
        _id: 'admin-hardcoded-id',
        role: 'admin',
        name: 'Qorix Admin',
        email: 'admin@qorix.com'
      });
      
      return res.json({
        success: true,
        message: 'تم تسجيل دخول الأدمن بنجاح',
        token,
        user: {
          _id: 'admin-hardcoded-id',
          name: 'Qorix Admin',
          email: 'admin@qorix.com',
          role: 'admin'
        }
      });
    }

    // ب- التحقق من المستخدمين العاديين في قاعدة البيانات
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
    }

    // التحقق من كلمة المرور (سواء كانت مشفرة أو نص عادي)
    const isMatch = user.comparePassword 
      ? await user.comparePassword(password) 
      : (password === user.password);
    
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
    }

    const token = generateToken(user);

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ success: false, message: 'حدث خطأ في السيرفر' });
  }
});

// ===== 2. تسجيل الخروج (Logout) - اختياري لكن مفيد =====
router.post('/logout', (req, res) => {
  res.json({ success: true, message: 'تم تسجيل الخروج بنجاح' });
});

// ===== 3. Middleware للتحقق من التوكن (Auth Middleware) =====
// الدالة دي بتتأكد إن أي حد بيحاول يدخل صفحة محمية أو يعمل عملية (زي الحذف) معه توكن صحيح
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // الشكل المتوقع: Bearer TOKEN

  if (!token) {
    return res.status(401).json({ success: false, message: 'لا يوجد توكن وصول' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'velora_super_secret_key_2026_change_in_production');
    req.user = decoded; // بنضيف بيانات المستخدم للطلب عشان نستخدمها بعد كده
    next();
  } catch (err) {
    return res.status(403).json({ success: false, message: 'التوكن غير صالح أو منتهي الصلاحية' });
  }
};

// تصدير الدوال عشان نستخدمها في ملفات تانية (زي server.js أو routes التانية)
module.exports = { router, verifyToken };
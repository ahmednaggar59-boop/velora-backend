const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ===== 1. مسار تسجيل الدخول (Login Route) =====
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // ✅ التحقق من الأدمن الثابت أولاً وإصدار توكن حقيقي
    if (email === 'admin@qorix.com' && password === 'qorixAdmin2026!') {
      const token = jwt.sign(
        { 
          id: 'admin-hardcoded-id', 
          role: 'admin', 
          name: 'Qorix Admin',
          email: 'admin@qorix.com' 
        },
        process.env.JWT_SECRET || 'velora_super_secret_key_2026_change_in_production',
        { expiresIn: '30d' }
      );
      
      return res.json({
        success: true,
        message: 'Login successful (Hardcoded Admin)',
        token,
        user: {
          _id: 'admin-hardcoded-id',
          name: 'Qorix Admin',
          email: 'admin@qorix.com',
          role: 'admin'
        }
      });
    }

    // التحقق من المستخدمين العاديين في قاعدة البيانات
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'بيانات الدخول غير صحيحة' });
    }

    const isMatch = user.comparePassword ? await user.comparePassword(password) : (password === user.password);
    
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'بيانات الدخول غير صحيحة' });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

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
    res.status(500).json({ success: false, message: 'خطأ في السيرفر' });
  }
});

// ===== 2. مسار إنشاء حساب جديد (Register Route) - الحل لمشكلة 404 =====
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    
    // التحقق إن المستخدم مش موجود قبل كده
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'البريد الإلكتروني مسجل بالفعل' });
    }

    // إنشاء مستخدم جديد
    const user = await User.create({ name, email, phone, password });
    
    // إصدار توكن تلقائي بعد التسجيل عشان يدخل مباشرة
    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      success: true,
      message: 'تم إنشاء الحساب بنجاح',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Register Error:', error);
    res.status(500).json({ success: false, message: 'خطأ في السيرفر أثناء إنشاء الحساب' });
  }
});

module.exports = router;
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User'); // تأكد إن المسار صح لموديل اليوزر

// ===== Login Route (Fixed for Hardcoded Admin) =====
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // 1. التحقق من الأدمن الثابت أولاً وإصدار توكن حقيقي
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

    // 2. التحقق من المستخدمين العاديين في قاعدة البيانات
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'بيانات الدخول غير صحيحة' });
    }

    // لو الموديل فيه دالة comparePassword استخدمها، وإلا قارن الباسورد مباشرة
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

module.exports = router;
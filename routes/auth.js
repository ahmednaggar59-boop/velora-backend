const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ===== مسار تسجيل الدخول =====
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // 1. التحقق من الأدمن الثابت (دائماً الأول)
    if (email === 'admin@qorix.com' && password === 'qorixAdmin2026!') {
      const token = jwt.sign(
        { id: 'admin-hardcoded-id', role: 'admin', name: 'Qorix Admin', email: 'admin@qorix.com' },
        process.env.JWT_SECRET || 'velora_super_secret_key_2026_change_in_production',
        { expiresIn: '30d' }
      );
      
      return res.json({
        success: true,
        message: 'Login successful',
        token,
        user: { _id: 'admin-hardcoded-id', name: 'Qorix Admin', email: 'admin@qorix.com', role: 'admin' }
      });
    }

    // 2. البحث عن المستخدم
    console.log(`🔍 Searching for user: ${email}`);
    const user = await User.findOne({ email });
    
    if (!user) {
      console.log('❌ User not found');
      return res.status(401).json({ success: false, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
    }

    // 3. التحقق من الباسورد (مهم جداً: التأكد من وجود دالة المقارنة)
    let isMatch = false;
    if (typeof user.comparePassword === 'function') {
      isMatch = await user.comparePassword(password);
    } else if (user.password) {
      // لو مفيش دالة comparePassword، قارن مباشرة (للأكاونتات القديمة أو البسيطة)
      isMatch = (password === user.password);
    }
    
    console.log(`🔐 Password match result: ${isMatch}`);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
    }

    // 4. إصدار التوكن
    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET || 'velora_super_secret_key_2026_change_in_production',
      { expiresIn: '30d' }
    );

    console.log('✅ Login successful for:', user.email);
    res.json({ 
      success: true, 
      token, 
      user: { _id: user._id, name: user.name, email: user.email, role: user.role } 
    });

  } catch (error) {
    // هنا هنطبع الخطأ بالتفصيل عشان نعرفه من اللوجز
    console.error('💥 LOGIN ERROR DETAILS:', error);
    console.error('💥 ERROR STACK:', error.stack);
    
    res.status(500).json({ 
      success: false, 
      message: 'حدث خطأ داخلي في السيرفر، يرجى مراجعة السجلات' 
    });
  }
});

// ===== مسار إنشاء حساب جديد =====
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    
    console.log(`📝 Register attempt for: ${email}`);

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'البريد الإلكتروني مسجل بالفعل' });
    }

    // إنشاء المستخدم (Model User هو اللي بيشفر الباسورد أوتوماتيك لو معمول له Pre-save hook)
    const user = await User.create({ name, email, phone, password });
    
    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET || 'velora_super_secret_key_2026_change_in_production',
      { expiresIn: '30d' }
    );

    console.log('✅ Registration successful for:', user.email);
    res.status(201).json({
      success: true,
      message: 'تم إنشاء الحساب بنجاح',
      token,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role }
    });

  } catch (error) {
    console.error('💥 REGISTER ERROR DETAILS:', error);
    console.error('💥 ERROR STACK:', error.stack);
    
    res.status(500).json({ 
      success: false, 
      message: 'فشل إنشاء الحساب بسبب خطأ في السيرفر' 
    });
  }
});

module.exports = router;
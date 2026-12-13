const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { sendEmail } = require('../utils/email');

const JWT_SECRET = process.env.JWT_SECRET || 'velora_super_secret_key_2026';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '30d';

// ============ REGISTER (مع OTP) ============
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'البريد الإلكتروني مسجل بالفعل' });
    }

    const user = await User.create({ name, email, phone, password });

    // توليد OTP
    const otp = user.generateOTP();
    await user.save({ validateBeforeSave: false });

    // إرسال OTP بالإيميل
    try {
      await sendEmail({
        to: user.email,
        subject: 'كود التحقق - VELORA',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; text-align: center;">
            <h2 style="color: #c9a961;">مرحباً ${user.name}! 🎉</h2>
            <p>كود التحقق الخاص بك هو:</p>
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #c9a961; margin: 20px 0;">${otp}</div>
            <p style="color: #888;">هذا الكود صالح لمدة 10 دقائق.</p>
            <p style="color: #888; font-size: 12px;">إذا لم تقم بإنشاء هذا الحساب، يرجى تجاهل هذه الرسالة.</p>
          </div>
        `
      });
    } catch (emailError) {
      console.log('Email error:', emailError.message);
    }

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRE
    });

    res.status(201).json({
      success: true,
      user: user.toJSON(),
      token,
      message: 'تم إنشاء الحساب. تم إرسال كود التحقق إلى بريدك الإلكتروني.',
      requiresOTP: true
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ VERIFY OTP ============
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'المستخدم غير موجود' });
    }

    const isValid = user.verifyOTP(otp);
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'كود التحقق غير صحيح أو منتهي الصلاحية' });
    }

    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: 'تم التحقق من الحساب بنجاح',
      user: user.toJSON()
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ RESEND OTP ============
router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'المستخدم غير موجود' });
    }

    const otp = user.generateOTP();
    await user.save({ validateBeforeSave: false });

    try {
      await sendEmail({
        to: user.email,
        subject: 'كود التحقق الجديد - VELORA',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; text-align: center;">
            <h2 style="color: #c9a961;">كود تحقق جديد 🔑</h2>
            <p>مرحباً ${user.name}،</p>
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #c9a961; margin: 20px 0;">${otp}</div>
            <p style="color: #888;">هذا الكود صالح لمدة 10 دقائق.</p>
          </div>
        `
      });
    } catch (emailError) {
      console.log('Email error:', emailError.message);
    }

    res.json({
      success: true,
      message: 'تم إرسال كود تحقق جديد'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ LOGIN ============
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'بيانات الدخول غير صحيحة' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'بيانات الدخول غير صحيحة' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'الحساب معطل' });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRE
    });

    res.json({
      success: true,
      user: user.toJSON(),
      token
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ GET PROFILE ============
router.get('/profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ success: false, message: 'يجب تسجيل الدخول' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'المستخدم غير موجود' });
    }

    res.json({ success: true, user: user.toJSON() });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ UPDATE PROFILE ============
router.put('/profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ success: false, message: 'يجب تسجيل الدخول' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'المستخدم غير موجود' });
    }

    const { name, email, phone, address, city } = req.body;
    if (name) user.name = name;
    if (email) user.email = email;
    if (phone) user.phone = phone;
    if (address !== undefined) user.address = address;
    if (city !== undefined) user.city = city;

    await user.save();

    res.json({ success: true, user: user.toJSON() });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ FORGOT PASSWORD (مع OTP) ============
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'البريد الإلكتروني غير مسجل' });
    }

    // توليد OTP
    const otp = user.generateOTP();
    await user.save({ validateBeforeSave: false });

    // إرسال OTP بالإيميل
    try {
      await sendEmail({
        to: user.email,
        subject: 'كود إعادة تعيين كلمة المرور - VELORA',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; text-align: center;">
            <h2 style="color: #c9a961;">إعادة تعيين كلمة المرور 🔐</h2>
            <p>مرحباً ${user.name}،</p>
            <p>كود إعادة تعيين كلمة المرور الخاص بك هو:</p>
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #c9a961; margin: 20px 0;">${otp}</div>
            <p style="color: #888;">هذا الكود صالح لمدة 10 دقائق.</p>
            <p style="color: #888; font-size: 12px;">إذا لم تطلب هذا، يرجى تجاهل هذه الرسالة.</p>
          </div>
        `
      });
    } catch (emailError) {
      console.log('Email error:', emailError.message);
    }

    res.json({
      success: true,
      message: 'تم إرسال كود التحقق إلى بريدك الإلكتروني'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ RESET PASSWORD (بـ OTP) ============
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'المستخدم غير موجود' });
    }

    const isValid = user.verifyOTP(otp);
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'كود التحقق غير صحيح أو منتهي الصلاحية' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
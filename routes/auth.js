const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ===== Hardcoded Admin Credentials (The Ultimate Fix) =====
const ADMIN_EMAIL = 'admin@qorix.com';
const ADMIN_PASSWORD = 'qorixAdmin2026!';
const JWT_SECRET = process.env.JWT_SECRET || 'velora_super_secret_key_2026_change_in_production';

// ===== Login Route =====
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Check for Hardcoded Admin First
    if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      const token = jwt.sign(
        { 
          id: 'admin-hardcoded-id', 
          role: 'admin', 
          name: 'Qorix Admin',
          email: ADMIN_EMAIL 
        },
        JWT_SECRET,
        { expiresIn: '30d' }
      );
      
      return res.json({
        success: true,
        message: 'Login successful (Hardcoded Admin)',
        token,
        user: {
          _id: 'admin-hardcoded-id',
          name: 'Qorix Admin',
          email: ADMIN_EMAIL,
          role: 'admin'
        }
      });
    }

    // 2. Normal User Login from Database
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'بيانات الدخول غير صحيحة' });
    }

    // Check password (assuming you have comparePassword method in User model)
    // If not, replace with: if (password !== user.password) ...
    const isMatch = await user.comparePassword ? await user.comparePassword(password) : (password === user.password);
    
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'بيانات الدخول غير صحيحة' });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      JWT_SECRET,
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

// ===== Register Route (Optional - keep as is) =====
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ success: false, message: 'البريد الإلكتروني مسجل بالفعل' });
    }

    user = new User({ name, email, password, phone });
    await user.save();

    const token = jwt.sign(
      { id: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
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
    console.error('Register Error:', error);
    res.status(500).json({ success: false, message: 'خطأ في السيرفر' });
  }
});

module.exports = router;
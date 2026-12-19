const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware للتحقق من تسجيل الدخول (معدل ليدعم الأدمن الثابت)
exports.protect = async (req, res, next) => {
  try {
    let token;

    // 1. التحقق من الـ Header أو Cookie
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized - No token provided' });
    }

    // 2. فك تشفير التوكن
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'velora_super_secret_key_2026_change_in_production');
    
    // 3. التعامل مع الأدمن الثابت (Hardcoded Admin Fix)
    if (decoded.id === 'admin-hardcoded-id') {
      req.user = {
        _id: 'admin-hardcoded-id',
        name: 'Qorix Admin',
        email: 'admin@qorix.com',
        role: 'admin',
        isActive: true
      };
      return next(); // تخطي البحث في الداتابيز والتمرير للروت التالي
    }

    // 4. البحث عن المستخدم العادي في الداتابيز
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account is deactivated' });
    }

    // 5. إضافة المستخدم للـ request
    req.user = user;
    next();

  } catch (error) {
    console.error('Auth Middleware Error:', error.message);
    return res.status(401).json({ success: false, message: 'Not authorized - Invalid token' });
  }
};
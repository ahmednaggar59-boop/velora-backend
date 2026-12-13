const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware للتحقق من تسجيل الدخول
exports.protect = async (req, res, next) => {
  try {
    let token;

    // التحقق من الـ Header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    // التحقق من الـ Cookie
    else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    // لو مفيش token
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized - No token provided'
      });
    }

    // التحقق من صحة الـ token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // البحث عن المستخدم
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User no longer exists'
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    // إضافة المستخدم للـ request
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized - Invalid token'
    });
  }
};
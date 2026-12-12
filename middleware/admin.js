// Middleware للتحقق من صلاحيات الأدمن
exports.admin = (req, res, next) => {
  // التحقق من أن المستخدم مسجل دخول وهو أدمن
  if (req.user && req.user.role === 'admin') {
    next(); // السماح بالمرور
  } else {
    return res.status(403).json({
      success: false,
      message: 'Admin access required - You do not have permission'
    });
  }
};
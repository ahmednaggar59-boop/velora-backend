const jwt = require('jsonwebtoken');
const User = require('../models/User');
exports.protect = async (req, res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return res.status(401).json({success:false,message:'يجب تسجيل الدخول'});
  let decoded;
  try { decoded = jwt.verify(token, process.env.JWT_SECRET, {algorithms:['HS256']}); }
  catch { return res.status(401).json({success:false,message:'جلسة غير صالحة'}); }
  if (!/^[a-f0-9]{24}$/i.test(decoded.id || '')) return res.status(401).json({success:false,message:'جلسة غير صالحة'});
  try {
    const user = await User.findById(decoded.id).select('+tokenVersion -password');
    if (!user || user.isActive === false || (decoded.ver||0)!==(user.tokenVersion||0) || (user.role==='admin' && (decoded.adminSession!==true||process.env.QORIX_ADMIN_EMAIL_OTP==='1'&&decoded.adminOtp!==true))) return res.status(401).json({success:false,message:'الحساب غير متاح'});
    req.user = user;
    next();
  } catch(error) { next(error); }
};

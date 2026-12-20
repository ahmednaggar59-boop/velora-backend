const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const rateLimit=require('express-rate-limit');
const loginLimit=rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:true,legacyHeaders:false,message:{success:false,message:'محاولات كثيرة. حاول لاحقاً'}});

// التأكد من وجود مفتاح التشفير
const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing in environment variables');
  }
  return process.env.JWT_SECRET;
};

// إصدار التوكن بنفس الطريقة في جميع المسارات
const createToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      name: user.name
    },
    getJwtSecret(),
    { expiresIn: '30d' }
  );
};

// بيانات المستخدم التي نرسلها للواجهة
const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role
});

// ===== تسجيل الدخول =====
router.post('/login', loginLimit, async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'يرجى إدخال البريد الإلكتروني وكلمة المرور'
      });
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'هذا الحساب غير مفعل'
      });
    }

    if (typeof user.comparePassword !== 'function') {
      console.error('User model is missing comparePassword()');
      return res.status(500).json({
        success: false,
        message: 'تعذر التحقق من كلمة المرور'
      });
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
      });
    }

    const token = createToken(user);

    return res.status(200).json({
      success: true,
      message: 'تم تسجيل الدخول بنجاح',
      token,
      user: publicUser(user)
    });

  } catch (error) {
    console.error('LOGIN ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تسجيل الدخول'
    });
  }
});

// ===== إنشاء حساب جديد =====
router.post('/register', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const password = String(req.body.password || '');

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'الاسم والبريد الإلكتروني وكلمة المرور مطلوبة'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'كلمة المرور يجب ألا تقل عن 6 أحرف'
      });
    }

    const existingUser = await User.findOne({ email }).select('+password');

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'البريد الإلكتروني مسجل بالفعل'
      });
    }

    // لا نسمح بإنشاء حساب أدمن من التسجيل العام
    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: 'user'
    });

    const token = createToken(user);

    return res.status(201).json({
      success: true,
      message: 'تم إنشاء الحساب بنجاح',
      token,
      user: publicUser(user)
    });

  } catch (error) {
    console.error('REGISTER ERROR:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'البريد الإلكتروني مسجل بالفعل'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'فشل إنشاء الحساب بسبب خطأ في السيرفر'
    });
  }
});

const {protect}=require('../middleware/auth');
router.get('/profile',protect,(req,res)=>res.json({success:true,user:req.user}));
router.put('/profile',protect,async(req,res,next)=>{
 try {
   const fields=Object.fromEntries(Object.entries(req.body).filter(([k])=>['name','email','phone'].includes(k)));
   const user=await User.findByIdAndUpdate(req.user._id,fields,{new:true,runValidators:true});
   res.json({success:true,user});
 }catch(e){next(e)}
});
module.exports = router;
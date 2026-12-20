const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto=require('crypto');
const {sendEmail}=require('../utils/email');
const digest=v=>crypto.createHmac('sha256',process.env.JWT_SECRET).update(v).digest('hex');
const genericReset={success:true,message:'إذا كان الحساب مؤهلاً، سيصل رابط الاستعادة إلى بريدك.'};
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
const createToken = (user,otp=false) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      name: user.name,ver:user.tokenVersion||0,adminSession:user.role==='admin',adminOtp:otp
    },
    getJwtSecret(),
    { expiresIn: user.role==='admin'?'4h':'7d' }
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

    const user = await User.findOne({ email }).select('+password +tokenVersion');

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

    if(user.role==='admin'&&process.env.QORIX_ADMIN_EMAIL_OTP==='1'){
      if(!process.env.EMAIL_USER||!process.env.EMAIL_PASS)return res.status(503).json({success:false,message:'البريد الأمني غير مهيأ. تواصل مع مالك المتجر.'});
      const challenge=crypto.randomBytes(32).toString('hex'),code=String(crypto.randomInt(0,1000000)).padStart(6,'0');
      await User.updateOne({_id:user._id},{$set:{loginChallenge:challenge,loginHash:digest(challenge+':'+code),loginUntil:new Date(Date.now()+5*60000)}});
      await sendEmail({to:user.email,subject:'QORIX — رمز دخول الإدارة',html:'<p>رمز الدخول: <strong>'+code+'</strong></p><p>صالح لمدة خمس دقائق. لا تشاركه.</p>'});
      return res.json({success:true,otpRequired:true,challenge});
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

    if (password.length < 10 || Buffer.byteLength(password)>72) {
      return res.status(400).json({
        success: false,
        message: 'كلمة المرور الجديدة يجب أن تكون 10 أحرف على الأقل و72 بايت على الأكثر'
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

router.post('/admin-otp',loginLimit,async(req,res,next)=>{
 try{
  const {challenge,code}=req.body;
  if(typeof challenge!=='string'||!/^[a-f0-9]{64}$/.test(challenge)||typeof code!=='string'||!/^\d{6}$/.test(code))return res.status(400).json({success:false,message:'رمز غير صالح'});
  const user=await User.findOneAndUpdate({role:'admin',isActive:true,loginChallenge:challenge,loginHash:digest(challenge+':'+code),loginUntil:{$gt:new Date()}},{$unset:{loginChallenge:1,loginHash:1,loginUntil:1}},{new:true}).select('+tokenVersion');
  if(!user)return res.status(400).json({success:false,message:'الرمز خطأ أو انتهت صلاحيته'});
  res.json({success:true,token:createToken(user,true),user:publicUser(user)});
 }catch(e){next(e)}
});
router.post('/forgot',async(req,res,next)=>{
 if(!process.env.EMAIL_USER||!process.env.EMAIL_PASS)return res.status(503).json({success:false,message:'خدمة الاستعادة غير مهيأة حالياً. تواصل مع الدعم.'});
 const email=typeof req.body.email==='string'?req.body.email.trim().toLowerCase():'';
 if(!email||email.length>200)return res.status(400).json({success:false,message:'أدخل البريد الإلكتروني.'});
 res.json(genericReset);
 // Do not reveal whether the user exists. Admin recovery is separate.
 void (async()=>{const user=await User.findOne({email,role:'user',isActive:true});if(!user)return;
 const raw=crypto.randomBytes(32).toString('hex');
 await User.updateOne({_id:user._id},{$set:{resetHash:digest(raw),resetUntil:new Date(Date.now()+15*60000)}});
 const url='https://qorix-dsx.pages.dev/reset.html#'+raw;
 await sendEmail({to:user.email,subject:'QORIX — استعادة كلمة المرور',html:'<p>رابط استعادة حسابك صالح 15 دقيقة: <a href="'+url+'">استعادة كلمة المرور</a></p><p>تجاهل الرسالة إن لم تطلب الاستعادة.</p>'});
 })().catch(e=>console.error('Reset email failed'));
});
router.post('/reset',async(req,res,next)=>{
 try{
 const {token,password}=req.body;
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)||typeof password!=='string'||password.length<10||Buffer.byteLength(password)>72)return res.status(400).json({success:false,message:'الرابط أو كلمة المرور غير صالحين'});
 const bcrypt=require('bcryptjs'),hash=await bcrypt.hash(password,10);
 const user=await User.findOneAndUpdate({resetHash:digest(token),resetUntil:{$gt:new Date()},role:'user',isActive:true},{$set:{password:hash},$inc:{tokenVersion:1},$unset:{resetHash:1,resetUntil:1}},{new:true});
 if(!user)return res.status(400).json({success:false,message:'انتهت صلاحية الرابط أو تم استخدامه.'});
 res.json({success:true,message:'تم تغيير كلمة المرور. سجل دخولك مرة أخرى.'});
 }catch(e){next(e)}
});
const {protect}=require('../middleware/auth');
router.get('/profile',protect,(req,res)=>res.json({success:true,user:req.user}));
router.put('/profile',protect,async(req,res,next)=>{
 try {
   const fields=Object.fromEntries(Object.entries(req.body).filter(([k])=>['name','phone'].includes(k)));
   const user=await User.findByIdAndUpdate(req.user._id,fields,{new:true,runValidators:true});
   res.json({success:true,user});
 }catch(e){next(e)}
});
module.exports = router;
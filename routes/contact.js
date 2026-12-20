
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const crypto = require('crypto');

// ============ MODELS ============
const MessageSchema = new mongoose.Schema({
  name: String,
  email: String,
  subject: String,
  message: String,
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const SellSchema = new mongoose.Schema({
  reference: { type: String, unique: true, sparse: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  game: String,
  level: String,
  description: String,
  price: Number,
  sellerName: String,
  sellerPhone: String,
  sellerEmail: String,
  images: [String],
  status: { type: String, default: 'pending' },
  updatedAt: Date,
  createdAt: { type: Date, default: Date.now }
});

const Message = mongoose.models.Message || mongoose.model('Message', MessageSchema);
const SellRequest = mongoose.models.SellRequest || mongoose.model('SellRequest', SellSchema);

// ============ ADMIN CHECK ============
const { protect } = require('../middleware/auth');
const { admin } = require('../middleware/admin');
const isAdmin = [protect, admin];

// ============ CONTACT FORM ============
router.post('/', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ message: 'الحقول مطلوبة' });
    }
    await Message.create({ name, email, subject: subject || 'تواصل معنا', message });
    res.status(201).json({ success: true, message: 'تم إرسال الرسالة بنجاح' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ============ MESSAGES ============

// إرسال رسالة جديدة
router.post('/message', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'جميع الحقول مطلوبة' });
    }
    await Message.create({ name, email, subject, message });
    res.status(201).json({ success: true, message: 'تم إرسال الرسالة بنجاح' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// جلب الرسائل (أدمن)
router.get('/messages', isAdmin, async (req, res) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 });
    res.json({ messages });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// تعليم كمقروءة
router.patch('/messages/:id/read', isAdmin, async (req, res) => {
  try {
    await Message.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// حذف رسالة
router.delete('/messages/:id', isAdmin, async (req, res) => {
  try {
    await Message.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ============ SELL ACCOUNTS ============

// إرسال طلب بيع
router.post('/sell', (req,res,next)=>req.headers.authorization?protect(req,res,next):next(), async (req, res) => {
  try {
    const { game, level, description, price, sellerName, sellerPhone, sellerEmail, images, attemptId } = req.body;
    if (!game || !level || !description || !price || !sellerName || !sellerPhone || !sellerEmail) {
      return res.status(400).json({ message: 'جميع الحقول مطلوبة' });
    }

    const reference='SELL-'+(/^[a-f0-9-]{36}$/i.test(attemptId || '')
      ? crypto.createHash('sha256').update('sell:'+attemptId+':'+(req.user?String(req.user._id):'guest')).digest('hex').slice(0,32)
      : crypto.randomBytes(16).toString('hex')).toUpperCase();

    const reply=(r,code)=>res.status(code).json({
      success:true,
      requestId:r.reference,
      request:{
        reference:r.reference,
        status:r.status,
        createdAt:r.createdAt,
        game:r.game
      }
    });

    if(attemptId){
      const existing=await SellRequest.findOne({reference});
      if(existing)return reply(existing,200);
    }

    try {
      const request=await SellRequest.create({
        reference,
        ...(req.user?{user:req.user._id}:{}),
        game,
        level,
        description,
        price,
        sellerName,
        sellerPhone,
        sellerEmail,
        images:images||[]
      });

      return reply(request,201);

    } catch(error) {
      if(error.code!==11000||!attemptId)throw error;
      const existing=await SellRequest.findOne({reference});
      if(!existing)throw error;
      return reply(existing,200);
    }

  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// جلب طلبات العميل المسجل
router.get('/sell/my',protect,async(req,res,next)=>{
  try {
    const requests=await SellRequest.find({
      user:req.user._id,
      reference:{$exists:true}
    }).select('reference status game createdAt updatedAt -_id').sort({createdAt:-1});

    res.set('Cache-Control','no-store').json({
      success:true,
      requests
    });

  }catch(e){next(e)}
});

// تتبع الطلب بالرقم المرجعي
router.get('/sell/track/:reference',async(req,res,next)=>{
  try{
    if(!/^SELL-[A-F0-9]{32}$/.test(req.params.reference)){
      return res.status(404).json({
        success:false,
        message:'الطلب غير موجود'
      });
    }

    const request=await SellRequest.findOne({
      reference:req.params.reference
    }).select('reference status createdAt updatedAt -_id');

    if(!request){
      return res.status(404).json({
        success:false,
        message:'الطلب غير موجود'
      });
    }

    res.set('Cache-Control','no-store').json({
      success:true,
      request
    });

  }catch(e){next(e)}
});

// جلب طلبات البيع (أدمن)
router.get('/sell', isAdmin, async (req, res) => {
  try {
    const requests = await SellRequest.find().sort({ createdAt: -1 });
    res.json({ requests });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// حذف طلب بيع
router.delete('/sell/:id', isAdmin, async (req, res) => {
  try {
    await SellRequest.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ============ ORDER STATUS & ARCHIVE ============

router.put('/sell/:id/status', isAdmin, async(req,res,next)=>{
  try {
    const {status}=req.body;

    if(!['pending','approved','completed','rejected'].includes(status)){
      return res.status(400).json({
        success:false,
        message:'حالة غير صالحة'
      });
    }

    const request=await SellRequest.findByIdAndUpdate(
      req.params.id,
      {
        status,
        updatedAt:new Date()
      },
      {
        new:true,
        runValidators:true
      }
    );

    if(!request){
      return res.status(404).json({
        success:false,
        message:'الطلب غير موجود'
      });
    }

    res.json({
      success:true,
      request
    });

  }catch(e){next(e)}
});

module.exports = router;

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');

const { protect } = require('../middleware/auth');
const { admin } = require('../middleware/admin');
const adminOnly = [protect, admin];
const {updatePurchaseStatus}=require('../utils/orderInventory');
const mongoose=require('mongoose');
router.get('/me', adminOnly, (req,res)=>res.json({success:true,user:req.user}));
// ===== إحصائيات لوحة التحكم =====
router.get('/stats', adminOnly, async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: 'pending' });
    const processingOrders = await Order.countDocuments({ status: 'processing' });
    const deliveredOrders = await Order.countDocuments({ status: 'completed' });
    const totalRevenue = await Order.aggregate([
      { $match: { status: 'completed', 'accounting.recordedAt': { $exists: true } } },
      { $group: { _id: null, total: { $sum: '$accounting.received' } } }
    ]);
    const totalUsers = await User.countDocuments();
    const totalProducts = await Product.countDocuments();

    res.json({
      success: true,
      stats: {
        totalOrders,
        pendingOrders,
        processingOrders,
        deliveredOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
        totalUsers,
        totalProducts
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== كل الطلبات (أدمن) =====
router.get('/orders', adminOnly, async (req, res) => {
  try {
    const { status, search } = req.query;
    let filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { orderId: { $regex: search, $options: 'i' } },
        { 'customer.name': { $regex: search, $options: 'i' } },
        { 'customer.email': { $regex: search, $options: 'i' } }
      ];
    }
    const orders = await Order.find(filter).select('+refundRecorded').sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== تفاصيل طلب (أدمن) =====
router.get('/orders/:id', adminOnly, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'الطلب غير موجود' });
    }
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== تحديث حالة الطلب (أدمن) =====
router.put('/orders/:id/status', adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'processing', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'حالة غير صالحة' });
    }
    const order = await updatePurchaseStatus(req.params.id,status);
    if (!order) {
      return res.status(404).json({ success: false, message: 'الطلب غير موجود' });
    }
    res.json({ success: true, message: 'تم تحديث حالة الطلب', order });
  } catch (error) {
    res.status(error.status||500).json({ success: false, message: error.status?error.message:'فشل تحديث الطلب' });
  }
});

// Only an operator who already reconciled a legacy order may mark it as manually reserved.
router.put('/orders/:id/reconcile-stock',adminOnly,async(req,res,next)=>{
 try{
  if(req.body.confirmAlreadyDeducted!==true)return res.status(400).json({success:false,message:'يجب تأكيد أن الكمية خصمت سابقاً.'});
  const order=await Order.findOneAndUpdate({_id:req.params.id,status:{$in:['pending','processing']},inventoryState:{$exists:false}},{$set:{inventoryState:'reserved'}},{new:true,runValidators:true});
  if(!order)return res.status(409).json({success:false,message:'الطلب ليس طلباً قديماً نشطاً غير محجوز.'});
  res.json({success:true,order});
 }catch(e){next(e)}
});

// Admin-only accounting. Values are recorded, never inferred from order status.
router.put('/orders/:id/accounting',adminOnly,async(req,res,next)=>{
 try{
  const {received,cost,fees}=req.body;
  if(![received,cost,fees].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1e12&&Math.abs(v*100-Math.round(v*100))<0.02))return res.status(400).json({success:false,message:'أدخل قيماً مالية صحيحة بالدولار.'});
  const order=await Order.findOneAndUpdate({_id:req.params.id,status:'completed',$or:[{refundRecorded:{$exists:false}},{refundRecorded:{$lte:received}}]},{$set:{accounting:{received,cost,fees,recordedAt:new Date()}}},{new:true,runValidators:true});
  if(!order)return res.status(409).json({success:false,message:'سجّل الحسابات للطلبات المسلّمة فقط.'});
  res.json({success:true,order});
 }catch(e){next(e)}
});
router.get('/notifications',adminOnly,async(req,res,next)=>{
 try{
  const Sell=mongoose.model('SellRequest');
  const [pCount,sCount,pLatest,sLatest]=await Promise.all([
   Order.countDocuments({status:{$in:['pending','processing']}}),Sell.countDocuments({status:{$in:['pending','approved']}}),
   Order.findOne().sort({createdAt:-1,_id:-1}).select('_id createdAt').lean(),
   Sell.findOne().sort({createdAt:-1,_id:-1}).select('_id createdAt').lean()
  ]);
  res.set('Cache-Control','no-store').json({success:true,purchaseCount:pCount,sellCount:sCount,latestPurchase:pLatest?._id||null,latestSell:sLatest?._id||null});
 }catch(e){next(e)}
});

// ===== كل المستخدمين (أدمن) =====
router.get('/users', adminOnly, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== تحديث بيانات المستخدم (أدمن) =====
router.put('/users/:id', adminOnly, async (req, res) => {
  try {
    const { name, email, phone, role, isActive } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'المستخدم غير موجود' });
    }
    if (name) user.name = name;
    if (email) user.email = email;
    if (phone) user.phone = phone;
    if (role) user.role = role;
    if (isActive !== undefined) user.isActive = isActive;
    await user.save();
    res.json({ success: true, message: 'تم تحديث بيانات المستخدم', user: user.toJSON() });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
const express = require('express');
const router = express.Router();
const Coupon = require('../models/Coupon');
const {protect}=require('../middleware/auth');
const {admin}=require('../middleware/admin');

// ============ GET ALL COUPONS ============
router.get('/', protect, admin, async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ GET SINGLE COUPON ============
router.get('/:id', protect, admin, async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'الكوبون غير موجود' });
    }
    res.json({ success: true, coupon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ CREATE COUPON ============
router.post('/', protect, admin, async (req, res) => {
  try {
    const { code, type, value, minOrder, maxUses, active } = req.body;

    if(typeof code!=='string'||!code.trim()||!['percentage','fixed'].includes(type)||!Number.isFinite(value)||value<=0||(type==='percentage'&&value>100))return res.status(400).json({success:false,message:'بيانات الكوبون غير صالحة'});
    const existing = await Coupon.findOne({ code: code.toUpperCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'هذا الكود مستخدم بالفعل' });
    }

    const coupon = await Coupon.create({
      code: code.toUpperCase(),
      type,
      value,
      minOrderAmount: minOrder || 0,
      usageLimit: maxUses || 0,
      isActive: active !== false,
      usedCount: 0
    });

    res.status(201).json({ success: true, coupon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ UPDATE COUPON ============
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'الكوبون غير موجود' });
    }
    res.json({ success: true, coupon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ DELETE COUPON ============
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'الكوبون غير موجود' });
    }
    res.json({ success: true, message: 'تم حذف الكوبون' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ VALIDATE COUPON ============
router.post('/validate', async (req, res) => {
  try {
    const { code, orderTotal } = req.body;
    if(typeof code!=='string'||!Number.isFinite(orderTotal)||orderTotal<0)return res.status(400).json({success:false,message:'Invalid coupon or total'});

    const coupon = await Coupon.findOne({
      code: code.toUpperCase(),
      isActive: true
    });

    if (!coupon) {
      return res.status(404).json({ success: false, message: 'كود الخصم غير صالح' });
    }

    if (!coupon.isValid()) {
      return res.status(400).json({ success: false, message: 'تم استخدام هذا الكود بالحد الأقصى' });
    }

    if (coupon.minOrderAmount && orderTotal < coupon.minOrderAmount) {
      return res.status(400).json({
        success: false,
        message: `الحد الأدنى للطلب ${coupon.minOrderAmount} ج.م`
      });
    }

    let discount = 0;
    if (coupon.type === 'percentage') {
      discount = (orderTotal * (coupon.value??coupon.discount)) / 100;
    } else {
      discount = (coupon.value??coupon.discount);
    }

    discount = Math.min(discount, orderTotal);

    // Validation is a preview; do not consume usage here.

    res.json({
      success: true,
      discount,
      message: 'تم تطبيق كود الخصم'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
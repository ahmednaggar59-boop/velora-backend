const express = require('express');
const router = express.Router();
const Coupon = require('../models/Coupon');

// ============ GET ALL COUPONS ============
router.get('/', async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ GET SINGLE COUPON ============
router.get('/:id', async (req, res) => {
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
router.post('/', async (req, res) => {
  try {
    const { code, type, value, minOrder, maxUses, active } = req.body;

    const existing = await Coupon.findOne({ code: code.toUpperCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'هذا الكود مستخدم بالفعل' });
    }

    const coupon = await Coupon.create({
      code: code.toUpperCase(),
      type,
      value,
      minOrder: minOrder || 0,
      maxUses: maxUses || null,
      active: active !== false,
      uses: 0
    });

    res.status(201).json({ success: true, coupon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ UPDATE COUPON ============
router.put('/:id', async (req, res) => {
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
router.delete('/:id', async (req, res) => {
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

    const coupon = await Coupon.findOne({
      code: code.toUpperCase(),
      active: true
    });

    if (!coupon) {
      return res.status(404).json({ success: false, message: 'كود الخصم غير صالح' });
    }

    if (coupon.maxUses && coupon.uses >= coupon.maxUses) {
      return res.status(400).json({ success: false, message: 'تم استخدام هذا الكود بالحد الأقصى' });
    }

    if (coupon.minOrder && orderTotal < coupon.minOrder) {
      return res.status(400).json({
        success: false,
        message: `الحد الأدنى للطلب ${coupon.minOrder} ج.م`
      });
    }

    let discount = 0;
    if (coupon.type === 'percentage') {
      discount = (orderTotal * coupon.value) / 100;
    } else {
      discount = coupon.value;
    }

    discount = Math.min(discount, orderTotal);

    coupon.uses = (coupon.uses || 0) + 1;
    await coupon.save();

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
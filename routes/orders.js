const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Order = require('../models/Order');
const User = require('../models/User');
const { sendEmail } = require('../utils/email');

// ===== Middleware للتحقق من تسجيل الدخول =====
const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }
    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized - No token provided' });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists' });
    }
    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account is deactivated' });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Not authorized - Invalid token' });
  }
};

// ===== إنشاء طلب جديد =====
router.post('/', protect, async (req, res) => {
  try {
    const { customer, items, subtotal, shipping, discount, couponCode, total, paymentMethod } = req.body;
    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'السلة فارغة' });
    }
    const orderNumber = 'STQ-' + Math.floor(100000 + Math.random() * 900000);
    const order = new Order({
      user: req.user._id,
      orderId: orderNumber,
      customer,
      items,
      subtotal,
      shipping,
      discount,
      couponCode,
      total,
      paymentMethod,
      status: 'pending'
    });
    await order.save();

    // إرسال إيميل تأكيد للعميل
    try {
      await sendEmail({
        to: customer.email,
        subject: `تأكيد طلبك - STORIQ | طلب #${orderNumber}`,
        html: `
          <div style="font-family: 'Cairo', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #0a0014; color: #fff;">
            <div style="text-align: center; padding: 20px; background: linear-gradient(135deg, #7c3aed, #c084fc); border-radius: 12px; margin-bottom: 20px;">
              <h1 style="margin: 0; font-size: 32px;">STORIQ</h1>
              <p style="margin: 5px 0 0; font-size: 14px;">Build • Launch • Grow</p>
            </div>
            <h2 style="color: #c084fc;">مرحباً ${customer.name}! 🎉</h2>
            <p>تم استلام طلبك بنجاح. سنتواصل معك قريباً لتأكيد التفاصيل.</p>
            <div style="background: #1a0b2e; padding: 20px; border-radius: 10px; margin: 20px 0;">
              <h3 style="color: #c084fc; margin-top: 0;">تفاصيل الطلب</h3>
              <p><strong>رقم الطلب:</strong> ${orderNumber}</p>
              <p><strong>الإجمالي:</strong> ${total} د.أ</p>
              <p><strong>طريقة الدفع:</strong> ${paymentMethod === 'cod' ? 'تحويل بنكي' : 'بطاقة ائتمان'}</p>
            </div>
            <p style="color: #a0a0a0;">شكراً لاختيارك STORIQ!</p>
          </div>
        `
      });
    } catch (emailError) {
      console.log('Email error:', emailError.message);
    }

    // إرسال إيميل إشعار للإدارة
    try {
      const adminEmail = process.env.ADMIN_EMAIL || 'info@storiq.com';
      await sendEmail({
        to: adminEmail,
        subject: `🔔 طلب جديد - STORIQ | طلب #${orderNumber}`,
        html: `
          <div style="font-family: 'Cairo', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #0a0014; color: #fff;">
            <h2 style="color: #c084fc;">🔔 طلب جديد وصل!</h2>
            <div style="background: #1a0b2e; padding: 20px; border-radius: 10px; margin: 20px 0;">
              <p><strong>رقم الطلب:</strong> ${orderNumber}</p>
              <p><strong>العميل:</strong> ${customer.name}</p>
              <p><strong>البريد:</strong> ${customer.email}</p>
              <p><strong>الهاتف:</strong> ${customer.phone}</p>
              <p><strong>الإجمالي:</strong> ${total} د.أ</p>
              <p><strong>طريقة الدفع:</strong> ${paymentMethod === 'cod' ? 'تحويل بنكي' : 'بطاقة ائتمان'}</p>
              ${customer.notes ? `<p><strong>ملاحظات:</strong> ${customer.notes}</p>` : ''}
            </div>
            <p>سجل دخولك للوحة الإدارة لمراجعة الطلب.</p>
          </div>
        `
      });
    } catch (emailError) {
      console.log('Admin email error:', emailError.message);
    }

    res.status(201).json({ success: true, message: 'تم إنشاء الطلب بنجاح', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== طلباتي =====
router.get('/my', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== كل الطلبات (أدمن) =====
router.get('/', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'غير مصرح' });
    }
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== تتبع الطلب برقم الطلب (بدون تسجيل دخول) =====
router.get('/track/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'لم يتم العثور على طلب بهذا الرقم' });
    }
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== تفاصيل طلب واحد =====
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'الطلب غير موجود' });
    }
    if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'غير مصرح' });
    }
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== تحديث حالة الطلب (أدمن) =====
router.put('/:id/status', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'غير مصرح' });
    }
    const { status } = req.body;
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'حالة غير صالحة' });
    }
    const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!order) {
      return res.status(404).json({ success: false, message: 'الطلب غير موجود' });
    }

    // إرسال إيميل للعميل عند تغيير الحالة
    try {
      const statusText = {
        pending: 'قيد المراجعة',
        processing: 'قيد التجهيز',
        shipped: 'تم الشحن',
        delivered: 'تم التسليم',
        cancelled: 'ملغي'
      };
      await sendEmail({
        to: order.customer.email,
        subject: `تحديث حالة طلبك - STORIQ | طلب #${order.orderId}`,
        html: `
          <div style="font-family: 'Cairo', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #0a0014; color: #fff;">
            <h2 style="color: #c084fc;">مرحباً ${order.customer.name}!</h2>
            <p>تم تحديث حالة طلبك <strong>#${order.orderId}</strong></p>
            <div style="background: #1a0b2e; padding: 20px; border-radius: 10px; margin: 20px 0; text-align: center;">
              <p style="font-size: 18px; margin: 0;">الحالة الجديدة:</p>
              <p style="font-size: 24px; color: #c084fc; font-weight: bold; margin: 10px 0 0;">${statusText[status]}</p>
            </div>
            <p style="color: #a0a0a0;">شكراً لاختيارك STORIQ!</p>
          </div>
        `
      });
    } catch (emailError) {
      console.log('Status email error:', emailError.message);
    }

    res.json({ success: true, message: 'تم تحديث حالة الطلب', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== إلغاء طلب =====
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'الطلب غير موجود' });
    }
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'غير مصرح' });
    }
    if (order.status === 'delivered' || order.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'لا يمكن إلغاء هذا الطلب' });
    }
    order.status = 'cancelled';
    await order.save();
    res.json({ success: true, message: 'تم إلغاء الطلب', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
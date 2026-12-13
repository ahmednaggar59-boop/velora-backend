const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const auth = require('../middleware/auth');

// ===== إنشاء طلب جديد =====
router.post('/', auth, async (req, res) => {
  try {
    const { customer, items, subtotal, shipping, discount, couponCode, total, paymentMethod } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'السلة فارغة' });
    }

    // توليد رقم طلب فريد
    const orderNumber = 'VEL-' + Math.floor(100000 + Math.random() * 900000);

    const order = new Order({
      user: req.user._id,
      orderId: orderNumber,
      customer: {
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        city: customer.city,
        district: customer.district,
        address: customer.address,
        notes: customer.notes
      },
      items: items.map(item => ({
        productId: item.productId,
        name: item.name,
        image: item.image,
        quantity: item.quantity,
        price: item.price
      })),
      subtotal,
      shipping,
      discount,
      couponCode,
      total,
      paymentMethod,
      status: 'pending'
    });

    await order.save();

    res.status(201).json({
      success: true,
      message: 'تم إنشاء الطلب بنجاح',
      order
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== جلب طلبات المستخدم الحالي =====
router.get('/my', auth, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 });

    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== جلب تفاصيل طلب واحد (بـ ID) =====
router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'الطلب غير موجود' });
    }

    // التأكد من أن الطلب يخص المستخدم الحالي (إلا لو أدمن)
    if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'غير مصرح لك بالوصول لهذا الطلب' });
    }

    res.json({ success: true, order });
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

// ===== تحديث حالة الطلب (للأدمن فقط) =====
router.put('/:id/status', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'غير مصرح' });
    }

    const { status } = req.body;
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'حالة غير صالحة' });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ success: false, message: 'الطلب غير موجود' });
    }

    res.json({ success: true, message: 'تم تحديث حالة الطلب', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== جلب كل الطلبات (للأدمن فقط) =====
router.get('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'غير مصرح' });
    }

    const orders = await Order.find()
      .sort({ createdAt: -1 });

    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== إلغاء طلب (للمستخدم) =====
router.put('/:id/cancel', auth, async (req, res) => {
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
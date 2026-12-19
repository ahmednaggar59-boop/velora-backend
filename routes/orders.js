const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Order = require('../models/Order');
const User = require('../models/User');
const { sendEmail } = require('../utils/email');

// ===== Middleware للتحقق من التوكن (اختياري) =====
// بنخليه اختياري عشان نسمح للعملاء الغير مسجلين بعمل طلبات
const optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }
    
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user && user.isActive) req.user = user;
    }
    next(); // دايماً بنكمل سواء فيه توكن ولا لا
  } catch (error) {
    next(); // لو التوكن غلط، بنكمل كزائر عادي
  }
};

// ==========================================
// 1. إنشاء طلب جديد (يدعم الزوار والمسجلين)
// ==========================================
router.post('/', optionalAuth, async (req, res) => {
  try {
    const { items, customer, total, notes, couponCode } = req.body;

    // التحقق من صحة البيانات
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'السلة فارغة أو غير صالحة' });
    }
    if (!customer || !customer.name || !customer.phone) {
      return res.status(400).json({ success: false, message: 'اسم العميل ورقم الهاتف مطلوبان' });
    }

    // توليد رقم طلب فريد
    const orderNumber = 'QX-' + Date.now().toString().slice(-6);

    // إنشاء الطلب
    const newOrder = await Order.create({
      user: req.user ? req.user._id : null, // ربط بالمستخدم لو مسجل
      orderId: orderNumber,
      items: items.map(item => ({
        productId: item.id,
        name: item.name,
        price: item.price,
        qty: item.qty,
        image: item.img
      })),
      customer: {
        name: customer.name.trim(),
        phone: customer.phone.trim(),
        email: customer.email?.trim() || ''
      },
      total: parseFloat(total) || 0,
      notes: notes?.trim() || '',
      couponCode: couponCode || null,
      status: 'pending',
      type: 'purchase'
    });

    console.log(`✅ New Order Created: ${orderNumber} by ${customer.name}`);

    // إرسال إيميل تأكيد للعميل (لو موجود إيميل)
    if (customer.email) {
      try {
        await sendEmail({
          to: customer.email,
          subject: `تأكيد طلبك - Qorix | طلب #${orderNumber}`,
          html: `
            <div style="font-family: 'Cairo', Arial; max-width: 600px; margin: auto; padding: 20px; background: #0a0a0a; color: #fff; border-radius: 12px;">
              <h2 style="color: #c9a961; text-align: center;">شكراً لطلبك من Qorix! 🎮</h2>
              <p>مرحباً ${customer.name}، تم استلام طلبك بنجاح.</p>
              <div style="background: #141414; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>رقم الطلب:</strong> ${orderNumber}</p>
                <p><strong>الإجمالي:</strong> $${total}</p>
                <p><strong>الحالة:</strong> قيد المراجعة</p>
              </div>
              <p style="text-align: center; color: #888;">سيقوم فريقنا بالتواصل معك قريباً عبر الواتساب.</p>
            </div>
          `
        });
      } catch (e) { console.log('Client email error:', e.message); }
    }

    // إرسال إشعار للإدارة
    try {
      const adminEmail = process.env.ADMIN_EMAIL || 'admin@qorix.com';
      await sendEmail({
        to: adminEmail,
        subject: `🔔 طلب جديد - Qorix | #${orderNumber}`,
        html: `
          <div style="font-family: 'Cairo', Arial; max-width: 600px; margin: auto; padding: 20px; background: #0a0a0a; color: #fff;">
            <h3 style="color: #c9a961;">طلب شراء جديد!</h3>
            <p><strong>العميل:</strong> ${customer.name}</p>
            <p><strong>الهاتف:</strong> ${customer.phone}</p>
            <p><strong>الإجمالي:</strong> $${total}</p>
            ${notes ? `<p><strong>ملاحظات:</strong> ${notes}</p>` : ''}
          </div>
        `
      });
    } catch (e) { console.log('Admin email error:', e.message); }

    res.status(201).json({ 
      success: true, 
      message: 'تم استلام طلبك بنجاح', 
      orderId: orderNumber 
    });

  } catch (error) {
    console.error('❌ Create Order Error:', error);
    res.status(500).json({ success: false, message: 'حدث خطأ أثناء حفظ الطلب' });
  }
});

// ==========================================
// 2. جلب جميع الطلبات (للأدمن فقط)
// ==========================================
router.get('/admin/orders', async (req, res) => {
  try {
    const orders = await Order.find({ type: 'purchase' })
      .sort({ createdAt: -1 })
      .limit(200);
    
    res.json({ success: true, orders });
  } catch (error) {
    console.error('❌ Fetch Orders Error:', error);
    res.status(500).json({ success: false, message: 'فشل جلب الطلبات' });
  }
});

// ==========================================
// 3. تحديث حالة الطلب (للأدمن)
// ==========================================
router.put('/admin/orders/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'processing', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'حالة غير صالحة' });
    }

    const order = await Order.findByIdAndUpdate(id, { status }, { new: true });
    if (!order) return res.status(404).json({ success: false, message: 'الطلب غير موجود' });

    console.log(`🔄 Order ${order.orderId} status -> ${status}`);
    res.json({ success: true, order });
  } catch (error) {
    console.error('❌ Update Status Error:', error);
    res.status(500).json({ success: false, message: 'فشل التحديث' });
  }
});

// ==========================================
// 4. حذف طلب (للأدمن)
// ==========================================
router.delete('/admin/orders/:id', async (req, res) => {
  try {
    const deleted = await Order.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'غير موجود' });
    
    res.json({ success: true, message: 'تم الحذف بنجاح' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'فشل الحذف' });
  }
});

module.exports = router;
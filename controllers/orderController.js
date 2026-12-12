const Order = require('../models/Order');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const { sendEmail, orderConfirmationEmail, orderStatusEmail } = require('../utils/email');

// 1️⃣ إنشاء طلب جديد
exports.createOrder = async (req, res, next) => {
  try {
    const { customer, items, subtotal, shipping, discount, total, coupon, paymentMethod } = req.body;

    // التحقق من وجود منتجات في الطلب
    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Order must contain at least one item'
      });
    }

    // التحقق من المنتجات والمخزون
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product not found: ${item.productId}`
        });
      }
      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Not enough stock for ${product.name}. Available: ${product.stock}`
        });
      }
    }

    // التحقق من كود الخصم لو موجود
    if (coupon) {
      const couponDoc = await Coupon.findOne({ code: coupon.toUpperCase() });
      if (!couponDoc || !couponDoc.isValid()) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired coupon'
        });
      }
      await Coupon.findByIdAndUpdate(couponDoc._id, { $inc: { usedCount: 1 } });
    }

    // إنشاء رقم الطلب
    const orderId = 'VL-' + Date.now().toString().slice(-8);

    // إنشاء الطلب
    const order = await Order.create({
      orderId,
      userId: req.user._id,
      customer,
      items,
      subtotal,
      shipping,
      discount,
      total,
      coupon: coupon || '',
      paymentMethod,
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid'
    });

    // تحديث مخزون المنتجات
    for (const item of items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: -item.quantity }
      });
    }

    // إرسال إيميل تأكيد الطلب
    try {
      const emailData = orderConfirmationEmail(
        customer.name,
        orderId,
        total,
        items
      );
      await sendEmail(emailData);
    } catch (error) {
      console.error('Email error:', error);
    }

    res.status(201).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// 2️⃣ عرض طلبات العميل الحالي
exports.getMyOrders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments({ userId: req.user._id })
    ]);

    res.json({
      success: true,
      orders,
      total,
      pages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    next(error);
  }
};

// 3️⃣ عرض كل الطلبات (أدمن فقط)
exports.getAllOrders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;
    const { status } = req.query;

    let query = {};
    if (status) query.status = status;

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('userId', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(query)
    ]);

    res.json({
      success: true,
      orders,
      total,
      pages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    next(error);
  }
};

// 4️⃣ عرض طلب واحد بالتفصيل
exports.getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // التحقق من الصلاحيات
    if (order.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// 5️⃣ تحديث حالة الطلب (أدمن فقط)
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

    // التحقق من صحة الحالة
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // تحديث الحالة فقط لو تغيرت
    if (order.status !== status) {
      order.status = status;
      order.statusHistory.push({
        status,
        note: note || '',
        changedAt: new Date()
      });

      // إرسال إيميل تحديث الحالة
      try {
        const emailData = orderStatusEmail(
          order.customer.email,
          order.customer.name,
          order.orderId,
          status
        );
        await sendEmail(emailData);
      } catch (error) {
        console.error('Email error:', error);
      }
    }

    await order.save();

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// 6️⃣ حذف طلب (أدمن فقط)
exports.deleteOrder = async (req, res, next) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({ success: true, message: 'Order deleted successfully' });
  } catch (error) {
    next(error);
  }
};
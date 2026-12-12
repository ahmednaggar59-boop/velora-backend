const Coupon = require('../models/Coupon');

// 1️⃣ عرض كل أكواد الخصم (أدمن فقط)
exports.getAllCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (error) {
    next(error);
  }
};

// 2️⃣ التحقق من كود الخصم (للعملاء)
exports.validateCoupon = async (req, res, next) => {
  try {
    const { code } = req.body;
    const coupon = await Coupon.findOne({ code: code.toUpperCase() });

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found'
      });
    }

    if (!coupon.isValid()) {
      return res.status(400).json({
        success: false,
        message: 'Coupon is expired or no longer valid'
      });
    }

    res.json({
      success: true,
      coupon: {
        code: coupon.code,
        discount: coupon.discount
      }
    });
  } catch (error) {
    next(error);
  }
};

// 3️⃣ إنشاء كود خصم جديد (أدمن فقط)
exports.createCoupon = async (req, res, next) => {
  try {
    const { code, discount, expiresAt, usageLimit } = req.body;

    const couponExists = await Coupon.findOne({ code: code.toUpperCase() });
    if (couponExists) {
      return res.status(400).json({
        success: false,
        message: 'Coupon code already exists'
      });
    }

    const coupon = await Coupon.create({
      code: code.toUpperCase(),
      discount,
      expiresAt,
      usageLimit
    });

    res.status(201).json({ success: true, coupon });
  } catch (error) {
    next(error);
  }
};

// 4️⃣ تحديث كود خصم (أدمن فقط)
exports.updateCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found'
      });
    }

    res.json({ success: true, coupon });
  } catch (error) {
    next(error);
  }
};

// 5️⃣ حذف كود خصم (أدمن فقط)
exports.deleteCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found'
      });
    }

    res.json({ success: true, message: 'Coupon deleted successfully' });
  } catch (error) {
    next(error);
  }
};
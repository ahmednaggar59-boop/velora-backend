const express = require('express');
const router = express.Router();
const couponController = require('../controllers/couponController');
const { protect } = require('../middleware/auth');
const { admin } = require('../middleware/admin');

// 1️⃣ التحقق من كود الخصم (عام - للكل)
router.post('/validate', couponController.validateCoupon);

// 2️⃣ عرض كل أكواد الخصم (أدمن فقط)
router.get('/', protect, admin, couponController.getAllCoupons);

// 3️⃣ إنشاء كود خصم جديد (أدمن فقط)
router.post('/', protect, admin, couponController.createCoupon);

// 4️⃣ تحديث كود خصم (أدمن فقط)
router.put('/:id', protect, admin, couponController.updateCoupon);

// 5️⃣ حذف كود خصم (أدمن فقط)
router.delete('/:id', protect, admin, couponController.deleteCoupon);

module.exports = router;
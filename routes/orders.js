const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { protect } = require('../middleware/auth');
const { admin } = require('../middleware/admin');

// 1️⃣ إنشاء طلب جديد (يحتاج تسجيل دخول)
router.post('/', protect, orderController.createOrder);

// 2️⃣ عرض طلبات العميل الحالي
router.get('/my', protect, orderController.getMyOrders);

// 3️⃣ عرض كل الطلبات (أدمن فقط)
router.get('/', protect, admin, orderController.getAllOrders);

// 4️⃣ عرض طلب واحد بالتفصيل
router.get('/:id', protect, orderController.getOrderById);

// 5️⃣ تحديث حالة الطلب (أدمن فقط)
router.put('/:id/status', protect, admin, orderController.updateOrderStatus);

// 6️⃣ حذف طلب (أدمن فقط)
router.delete('/:id', protect, admin, orderController.deleteOrder);

module.exports = router;
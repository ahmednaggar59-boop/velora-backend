const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { protect } = require('../middleware/auth');
const { admin } = require('../middleware/admin');

// 1️⃣ الحصول على كل المنتجات (عام)
router.get('/', productController.getProducts);

// 2️⃣ الحصول على منتج بالـ Slug (عام)
router.get('/slug/:slug', productController.getProductBySlug);

// 3️⃣ الحصول على منتج بالـ ID (عام)
router.get('/:id', productController.getProductById);

// 4️⃣ إضافة منتج جديد (أدمن فقط)
router.post('/', protect, admin, productController.createProduct);

// 5️⃣ تحديث منتج (أدمن فقط)
router.put('/:id', protect, admin, productController.updateProduct);

// 6️⃣ حذف منتج (أدمن فقط)
router.delete('/:id', protect, admin, productController.deleteProduct);

module.exports = router;
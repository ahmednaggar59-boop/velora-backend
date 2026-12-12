const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { admin } = require('../middleware/admin');

// 1️⃣ عرض كل العملاء (أدمن فقط)
router.get('/', protect, admin, userController.getAllUsers);

// 2️⃣ عرض بيانات عميل واحد (أدمن فقط)
router.get('/:id', protect, admin, userController.getUserById);

// 3️⃣ تحديث بيانات عميل (أدمن فقط)
router.put('/:id', protect, admin, userController.updateUser);

// 4️⃣ حذف عميل (أدمن فقط)
router.delete('/:id', protect, admin, userController.deleteUser);

module.exports = router;
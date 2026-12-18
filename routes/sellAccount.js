const express = require('express');
const router = express.Router();
const SellRequest = require('../models/SellRequest');
const auth = require('../middleware/auth');

// إرسال طلب بيع حساب جديد (من الموقع - بدون مصادقة)
router.post('/', async (req, res) => {
  try {
    const { game, level, description, price, sellerName, sellerPhone, sellerEmail, images } = req.body;
    if (!game || !level || !description || !price || !sellerName || !sellerPhone || !sellerEmail) {
      return res.status(400).json({ message: 'جميع الحقول مطلوبة' });
    }
    const newRequest = new SellRequest({
      game, level, description, price, sellerName, sellerPhone, sellerEmail,
      images: images || []
    });
    await newRequest.save();
    res.status(201).json({ success: true, message: 'تم إرسال طلب البيع بنجاح' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// جلب كل طلبات البيع (للأدمن فقط)
router.get('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح' });
    }
    const requests = await SellRequest.find().sort({ createdAt: -1 });
    res.json({ requests });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// حذف طلب بيع
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح' });
    }
    await SellRequest.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
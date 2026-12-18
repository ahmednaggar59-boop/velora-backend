const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const auth = require('../middleware/auth');

// ============ MODELS ============
const messageSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});
const Message = mongoose.model('Message', messageSchema);

const sellRequestSchema = new mongoose.Schema({
  game: { type: String, required: true },
  level: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  sellerName: { type: String, required: true },
  sellerPhone: { type: String, required: true },
  sellerEmail: { type: String, required: true },
  images: [{ type: String }],
  status: { type: String, default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});
const SellRequest = mongoose.model('SellRequest', sellRequestSchema);

// ============ MESSAGES ROUTES ============

// إرسال رسالة جديدة
router.post('/', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'جميع الحقول مطلوبة' });
    }
    const newMessage = new Message({ name, email, subject, message });
    await newMessage.save();
    res.status(201).json({ success: true, message: 'تم إرسال الرسالة بنجاح' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// جلب كل الرسائل (للأدمن)
router.get('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح' });
    }
    const messages = await Message.find().sort({ createdAt: -1 });
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// تعليم رسالة كمقروءة
router.patch('/:id/read', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح' });
    }
    await Message.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// حذف رسالة
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح' });
    }
    await Message.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ============ SELL ACCOUNT ROUTES ============

// إرسال طلب بيع حساب
router.post('/sell', async (req, res) => {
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

// جلب كل طلبات البيع (للأدمن)
router.get('/sell', auth, async (req, res) => {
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
router.delete('/sell/:id', auth, async (req, res) => {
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
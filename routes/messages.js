const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

// ============ MODELS ============
const MessageSchema = new mongoose.Schema({
  name: String,
  email: String,
  subject: String,
  message: String,
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const SellSchema = new mongoose.Schema({
  game: String,
  level: String,
  description: String,
  price: Number,
  sellerName: String,
  sellerPhone: String,
  sellerEmail: String,
  images: [String],
  status: { type: String, default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

const Message = mongoose.models.Message || mongoose.model('Message', MessageSchema);
const SellRequest = mongoose.models.SellRequest || mongoose.model('SellRequest', SellSchema);

// ============ ADMIN CHECK ============
function isAdmin(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'غير مصرح' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') return res.status(403).json({ message: 'غير مصرح' });
    req.user = decoded;
    next();
  } catch (e) {
    res.status(401).json({ message: 'غير مصرح' });
  }
}

// ============ MESSAGES ============

// إرسال رسالة (بدون تسجيل دخول)
router.post('/', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'جميع الحقول مطلوبة' });
    }
    await Message.create({ name, email, subject, message });
    res.status(201).json({ success: true, message: 'تم إرسال الرسالة بنجاح' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// جلب الرسائل (أدمن فقط)
router.get('/', isAdmin, async (req, res) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 });
    res.json({ messages });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// تعليم كمقروءة
router.patch('/:id/read', isAdmin, async (req, res) => {
  try {
    await Message.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// حذف رسالة
router.delete('/:id', isAdmin, async (req, res) => {
  try {
    await Message.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ============ SELL ACCOUNTS ============

// إرسال طلب بيع
router.post('/sell', async (req, res) => {
  try {
    const { game, level, description, price, sellerName, sellerPhone, sellerEmail, images } = req.body;
    if (!game || !level || !description || !price || !sellerName || !sellerPhone || !sellerEmail) {
      return res.status(400).json({ message: 'جميع الحقول مطلوبة' });
    }
    await SellRequest.create({ game, level, description, price, sellerName, sellerPhone, sellerEmail, images: images || [] });
    res.status(201).json({ success: true, message: 'تم إرسال طلب البيع بنجاح' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// جلب طلبات البيع (أدمن فقط)
router.get('/sell', isAdmin, async (req, res) => {
  try {
    const requests = await SellRequest.find().sort({ createdAt: -1 });
    res.json({ requests });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// حذف طلب بيع
router.delete('/sell/:id', isAdmin, async (req, res) => {
  try {
    await SellRequest.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
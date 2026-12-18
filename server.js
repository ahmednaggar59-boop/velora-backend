const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// ===== CORS Configuration =====
app.use(cors({
  origin: '*', // Allow all origins for now to fix 502
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
}));

// ===== Middleware =====
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ===== MongoDB Connection =====
const MONGODB_URI = process.env.MONGODB_URI;

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB Error:', err.message));

// ===== Routes =====
// تأكد إن المسارات دي موجودة فعلاً في مجلد routes
try {
  app.use('/api/admin', require('./routes/admin'));
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/categories', require('./routes/categories'));
  app.use('/api/contact', require('./routes/contact'));
  app.use('/api/coupons', require('./routes/coupons'));
  app.use('/api/newsletter', require('./routes/newsletter'));
  app.use('/api/orders', require('./routes/orders'));
  app.use('/api/payments', require('./routes/payments'));
  app.use('/api/products', require('./routes/products'));
  app.use('/api/stats', require('./routes/stats'));
  app.use('/api/upload', require('./routes/upload'));
  app.use('/api/users', require('./routes/users'));
} catch (error) {
  console.error('❌ Error loading routes:', error.message);
}

// ===== Health Check =====
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Qorix API is running', timestamp: new Date().toISOString() });
});

// ===== Error Handling =====
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: err.message || 'Server Error' });
});

// ===== Start Server =====
const PORT = process.env.PORT || 10000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Qorix Server running on port ${PORT}`);
  console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
});
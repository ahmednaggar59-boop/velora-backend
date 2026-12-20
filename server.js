const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
// Render runs behind a reverse proxy.
if(process.env.RENDER)app.set('trust proxy',1);

// ==========================================
// 1. إعدادات الأمان والأداء (CORS & Body Parser)
// ==========================================
app.use(cors({
  origin: '*', // مفتوح لكل الدومينات عشان المتجر الجديد يقدر يتصل
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
}));

// دعم ملفات JSON كبيرة (للصور المرفوعة كـ Base64)
app.use('/api/payments/webhook',express.raw({type:'application/json'}));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true }));

// ==========================================
// 2. الاتصال بقاعدة البيانات (MongoDB)
// ==========================================
const MONGODB_URI = process.env.MONGODB_URI;

if (!process.env.JWT_SECRET || !MONGODB_URI) {
  console.error('❌ FATAL: MONGODB_URI or JWT_SECRET is missing in environment variables!');
  process.exit(1);
}

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ MongoDB Connected Successfully'))
  .catch(err => {
    console.error('❌ MongoDB Connection Failed:', err.message);
    process.exit(1);
  });

// ==========================================
// 3. تحميل المسارات (Routes) بشكل آمن ومرن
// ==========================================
const routesDir = path.join(__dirname, 'routes');

// دالة مساعدة لتحميل الروتس وتجنب تعطل السيرفر لو ملف ناقص
const loadRoute = (routePath, apiPrefix) => {
  try {
    const fullPath = path.join(routesDir, routePath);
    if (fs.existsSync(fullPath)) {
      app.use(apiPrefix, require(fullPath));
      console.log(`🔗 Loaded Route: ${apiPrefix}`);
    } else {
      console.warn(`⚠️  Missing Route File: ${routePath} - Skipping...`);
    }
  } catch (error) {
    console.error(`❌ Error loading route ${routePath}:`, error.message);
  }
};

// تحميل جميع مسارات المشروع
loadRoute('admin.js', '/api/admin');
loadRoute('auth.js', '/api/auth');
loadRoute('categories.js', '/api/categories');
loadRoute('contact.js', '/api/contact');
loadRoute('coupons.js', '/api/coupons');
loadRoute('newsletter.js', '/api/newsletter');

// ✅ تحميل مسار الطلبات (يدعم order.js و orders.js تلقائياً)
if (fs.existsSync(path.join(routesDir, 'order.js'))) {
  app.use('/api/orders', require('./routes/order'));
  console.log('🔗 Loaded Route: /api/orders (from order.js)');
} else if (fs.existsSync(path.join(routesDir, 'orders.js'))) {
  app.use('/api/orders', require('./routes/orders'));
  console.log('🔗 Loaded Route: /api/orders (from orders.js)');
} else {
  console.warn('⚠️  No Order Route Found! Create order.js or orders.js in routes folder.');
}

loadRoute('payments.js', '/api/payments');
loadRoute('products.js', '/api/products');
loadRoute('stats.js', '/api/stats');
loadRoute('upload.js', '/api/upload');
loadRoute('users.js', '/api/users');

// ✅ تحميل مسار بيع الحسابات (لو موجود)
// Sell requests are mounted under /api/contact/sell.

// ==========================================
// 4. نقطة فحص الصحة (Health Check)
// ==========================================
app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    success: true, 
    message: 'Qorix API is running smoothly', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// ==========================================
// 5. معالجة الأخطاء العامة (Global Error Handler)
// ==========================================
app.use((err, req, res, next) => {
  console.error('💥 Global Error:', err.stack);
  res.status(err.status || 500).json({ 
    success: false, 
    message: err.message || 'Internal Server Error' 
  });
});

// التعامل مع المسارات غير الموجودة
app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint not found' });
});

// ==========================================
// 6. تشغيل السيرفر
// ==========================================
const PORT = process.env.PORT || 10000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Qorix Server is LIVE on port ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'production'}`);
  console.log(`🔒 CORS: Enabled for all origins`);
});
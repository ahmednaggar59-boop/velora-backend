const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const crypto = require('crypto');

dotenv.config();

const app = express();

// ============ MIDDLEWARE ============
app.use(cors({
  origin: [
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://localhost:3000',
    'https://velora-backend-gz1i.onrender.com',
    /^https:\/\/.*\.netlify\.app$/,
    /^https:\/\/.*\.vercel\.app$/,
    /^https:\/\/.*\.netlify\.com$/
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// ============ ROUTES ============
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

const productsRoutes = require('./routes/products');
app.use('/api/products', productsRoutes);

const categoriesRoutes = require('./routes/categories');
app.use('/api/categories', categoriesRoutes);

const ordersRoutes = require('./routes/orders');
app.use('/api/orders', ordersRoutes);

const usersRoutes = require('./routes/users');
app.use('/api/users', usersRoutes);

const paymentsRoutes = require('./routes/payments');
app.use('/api/payments', paymentsRoutes);

const contactRoutes = require('./routes/contact');
app.use('/api/contact', contactRoutes);

const newsletterRoutes = require('./routes/newsletter');
app.use('/api/newsletter', newsletterRoutes);

const couponsRoutes = require('./routes/coupons');
app.use('/api/coupons', couponsRoutes);

const statsRoutes = require('./routes/stats');
app.use('/api/stats', statsRoutes);

const uploadRoutes = require('./routes/upload');
app.use('/api/upload', uploadRoutes);

// ============ PASSWORD RESET ============
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const User = require('./models/User');
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'البريد الإلكتروني غير مسجل' });
    }
    
    // استخدم الدالة الموجودة في User.js
    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });
    
    res.json({ 
      success: true, 
      message: 'تم إنشاء رابط إعادة تعيين كلمة المرور',
      resetToken // في الإنتاج، ابعت ده في الإيميل
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    const User = require('./models/User');
    
    // اعمل hash للـ token عشان تقارنه باللي في الـ database
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() }
    });
    
    if (!user) {
      return res.status(400).json({ success: false, message: 'الرابط غير صالح أو منتهي الصلاحية' });
    }
    
    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();
    
    res.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ COUPON VALIDATION ============
app.post('/api/coupons/validate', async (req, res) => {
  try {
    const { code, orderTotal } = req.body;
    const Coupon = require('./models/Coupon');
    
    const coupon = await Coupon.findOne({ 
      code: code.toUpperCase(),
      active: true
    });
    
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'كود الخصم غير صالح' });
    }
    
    if (coupon.maxUses && coupon.uses >= coupon.maxUses) {
      return res.status(400).json({ success: false, message: 'تم استخدام هذا الكود بالحد الأقصى' });
    }
    
    if (coupon.minOrder && orderTotal < coupon.minOrder) {
      return res.status(400).json({ 
        success: false, 
        message: `الحد الأدنى للطلب ${coupon.minOrder} ج.م` 
      });
    }
    
    let discount = 0;
    if (coupon.type === 'percentage') {
      discount = (orderTotal * coupon.value) / 100;
    } else {
      discount = coupon.value;
    }
    
    discount = Math.min(discount, orderTotal);
    
    coupon.uses = (coupon.uses || 0) + 1;
    await coupon.save();
    
    res.json({ 
      success: true, 
      discount,
      message: 'تم تطبيق كود الخصم'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ HEALTH CHECK ============
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'VELORA API is running',
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.json({
    message: 'VELORA Backend API',
    version: '1.0.0'
  });
});

// ============ DATABASE ============
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB Connected'))
.catch((err) => {
  console.error('❌ MongoDB Error:', err.message);
  process.exit(1);
});

// ============ ERROR HANDLING ============
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ============ START ============
const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 VELORA running on port ${PORT}`);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err.message);
});
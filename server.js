const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const helmet=require('helmet');
const {rateLimit}=require('express-rate-limit');
require('dotenv').config();

const app = express();
// Render runs behind a reverse proxy.
if(process.env.RENDER)app.set('trust proxy',1);

// ==========================================
// 1. إعدادات الأمان والأداء (CORS & Body Parser)
// ==========================================
const allowed=new Set(['https://qorix-dsx.pages.dev',...(process.env.QORIX_ALLOWED_ORIGINS||'').split(',').map(v=>v.trim()).filter(Boolean)]);
app.use(helmet({contentSecurityPolicy:false,crossOriginResourcePolicy:false}));
app.use(cors({
 origin(origin,cb){const dev=process.env.NODE_ENV!=='production'&&/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin||'');const preview=/^https:\/\/[a-z0-9-]+\.qorix-dsx\.pages\.dev$/.test(origin||'');cb(null,!origin||allowed.has(origin)||dev||preview)},
 methods:['GET','POST','PUT','DELETE','PATCH','OPTIONS'],
 allowedHeaders:['Content-Type','Authorization','Accept']
}));
const limiter=(max,windowMs)=>rateLimit({windowMs,limit:max,standardHeaders:'draft-7',legacyHeaders:false,skip:req=>req.method==='OPTIONS',message:{success:false,message:'محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.'}});
const authLimiter=limiter(30,10*60*1000),orderLimiter=limiter(25,10*60*1000),readLimiter=limiter(350,60*1000);
app.use(['/api/auth/login','/api/auth/register'],authLimiter);
app.use(['/api/orders','/api/contact/sell'],(req,res,next)=>req.method==='POST'?orderLimiter(req,res,next):next());
app.use(['/api/orders/track','/api/contact/sell/track'],readLimiter);
app.use('/api',(req,res,next)=>{if(req.path.startsWith('/admin')||req.headers.authorization)res.set('Cache-Control','no-store');next()});
app.use('/api/store',limiter(100,60*1000));
app.use(['/api/auth/forgot','/api/auth/reset'],limiter(8,15*60*1000));
app.use('/api',(req,res,next)=>{
 if(['POST','PUT','DELETE','PATCH'].includes(req.method))res.on('finish',()=>{
  if(req.user?.role==='admin'&&res.statusCode>=200&&res.statusCode<300){
   require('./models/StoreOps').Audit.create({actor:req.user._id,method:req.method,path:req.path,status:res.statusCode}).catch(e=>console.error('Audit write failed:',e.message));
  }
 });next();
});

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
  .then(() => {console.log('✅ MongoDB Connected Successfully');const {expirePending}=require('./utils/orderInventory');let running=false;setInterval(async()=>{if(running)return;running=true;try{await expirePending()}catch(e){console.error('Expiry check failed:',e.message)}finally{running=false}},60000).unref();})
  .catch(err => {
    console.error('❌ MongoDB Connection Failed:', err.message);
    process.exit(1);
  });

// ==========================================
// 3. تحميل المسارات (Routes) بشكل آمن ومرن
// ==========================================
const routesDir = path.join(__dirname, 'routes');

// دالة مساعدة لتحميل الروتس وتجنب تعطل السيرفر لو ملف ناقص
const routeErrors=[];
const loadRoute = (routePath, apiPrefix) => {
  try {
    const fullPath = path.join(routesDir, routePath);
    if (fs.existsSync(fullPath)) {
      app.use(apiPrefix, require(fullPath));
      console.log(`🔗 Loaded Route: ${apiPrefix}`);
    } else {
      routeErrors.push(routePath);console.warn(`⚠️  Missing Route File: ${routePath} - Skipping...`);
    }
  } catch (error) {
    routeErrors.push(routePath);console.error(`❌ Error loading route ${routePath}:`, error.message);
  }
};

// تحميل جميع مسارات المشروع
loadRoute('admin.js', '/api/admin');
loadRoute('storeOps.js','/api/store');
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
  res.status(mongoose.connection.readyState===1&&!routeErrors.length?200:503).json({ 
    success: mongoose.connection.readyState===1&&!routeErrors.length, 
    message: mongoose.connection.readyState===1&&!routeErrors.length?'Qorix API running':'Database or routes unavailable', 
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
    message: err.status&&err.status<500?err.message:'تعذر إتمام العملية. حاول مرة أخرى.' 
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
  console.log(`🔒 CORS: Store origins and configured domains`);
});
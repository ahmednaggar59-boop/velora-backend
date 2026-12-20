const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const {protect}=require('../middleware/auth');
const {admin}=require('../middleware/admin');
const crypto=require('crypto');
const Product=require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const { sendEmail } = require('../utils/email');

// ===== Middleware للتحقق من التوكن (اختياري) =====
// بنخليه اختياري عشان نسمح للعملاء الغير مسجلين بعمل طلبات
const optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }
    
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user && user.isActive) req.user = user;
    }
    next(); // دايماً بنكمل سواء فيه توكن ولا لا
  } catch (error) {
    next(); // لو التوكن غلط، بنكمل كزائر عادي
  }
};

// ==========================================
// 1. إنشاء طلب جديد (يدعم الزوار والمسجلين)
// ==========================================
router.post('/', (req,res,next)=>req.headers.authorization?protect(req,res,next):next(), async (req, res) => {
  try {
    const { items, customer, notes, couponCode, attemptId } = req.body;

    // التحقق من صحة البيانات
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'السلة فارغة أو غير صالحة' });
    }
    if (!customer || !customer.name || !customer.phone) {
      return res.status(400).json({ success: false, message: 'اسم العميل ورقم الهاتف مطلوبان' });
    }

    // توليد رقم طلب فريد
    const orderNumber = 'QX-' + (/^[a-f0-9-]{36}$/i.test(attemptId || '')
      ? crypto.createHash('sha256').update('purchase:'+attemptId+':'+(req.user?String(req.user._id):'guest')).digest('hex').slice(0,32)
      : crypto.randomBytes(16).toString('hex')).toUpperCase();
    if (attemptId) {
      const existing = await Order.findOne({orderId:orderNumber});
      if (existing) return res.json({success:true,orderId:existing.orderId,order:{orderId:existing.orderId,status:existing.status,total:existing.total,createdAt:existing.createdAt}});
    }

    // Use catalog prices, never trust browser totals.
    const normalized=[];
    for(const item of items){
      const id=item.productId||item.id, qty=Number(item.quantity??item.qty??1);
      if(!/^[a-f0-9]{24}$/i.test(id||'')||!Number.isSafeInteger(qty)||qty<1||qty>999) return res.status(400).json({success:false,message:'منتج أو كمية غير صالحة'});
      const product=await Product.findById(id);
      if(!product||product.stock<qty) return res.status(400).json({success:false,message:'المنتج غير متاح'});
      normalized.push({productId:id,name:product.name,price:product.price,qty,image:product.images[0]||''});
    }
    const calculatedTotal=Math.round(normalized.reduce((sum,item)=>sum+item.price*item.qty,0)*100)/100;
    let newOrder;
    try { newOrder=await Order.create({
      user:req.user?req.user._id:null, orderId:orderNumber, items:normalized,
      customer: {
        name: customer.name.trim(),
        phone: customer.phone.trim(),
        email: customer.email?.trim() || ''
      },
      total: calculatedTotal,
      notes: notes?.trim() || '',
      couponCode: couponCode || null,
      status: 'pending',
      type: 'purchase'
    }); } catch (error) {
      if (error.code !== 11000 || !attemptId) throw error;
      const existing=await Order.findOne({orderId:orderNumber});
      if (!existing) throw error;
      return res.json({success:true,orderId:existing.orderId,order:{orderId:existing.orderId,status:existing.status,total:existing.total,createdAt:existing.createdAt}});
    }
    res.status(201).json({success:true,message:'تم استلام طلبك بنجاح',orderId:orderNumber,order:{orderId:orderNumber,status:newOrder.status,total:newOrder.total,createdAt:newOrder.createdAt}});
    // Email delivery must never delay the customer's confirmation.
    void (async()=>{

    console.log(`✅ New Order Created: ${orderNumber} by ${customer.name}`);

    // إرسال إيميل تأكيد للعميل (لو موجود إيميل)
    if (customer.email) {
      try {
        await sendEmail({
          to: customer.email,
          subject: `تأكيد طلبك - Qorix | طلب #${orderNumber}`,
          html: `
            <div style="font-family: 'Cairo', Arial; max-width: 600px; margin: auto; padding: 20px; background: #0a0a0a; color: #fff; border-radius: 12px;">
              <h2 style="color: #c9a961; text-align: center;">شكراً لطلبك من Qorix! 🎮</h2>
              <p>مرحباً ${customer.name}، تم استلام طلبك بنجاح.</p>
              <div style="background: #141414; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>رقم الطلب:</strong> ${orderNumber}</p>
                <p><strong>الإجمالي:</strong> $${calculatedTotal}</p>
                <p><strong>الحالة:</strong> قيد المراجعة</p>
              </div>
              <p style="text-align: center; color: #888;">سيقوم فريقنا بالتواصل معك قريباً عبر الواتساب.</p>
            </div>
          `
        });
      } catch (e) { console.log('Client email error:', e.message); }
    }

    // إرسال إشعار للإدارة
    try {
      const adminEmail = process.env.ADMIN_EMAIL || 'admin@qorix.com';
      await sendEmail({
        to: adminEmail,
        subject: `🔔 طلب جديد - Qorix | #${orderNumber}`,
        html: `
          <div style="font-family: 'Cairo', Arial; max-width: 600px; margin: auto; padding: 20px; background: #0a0a0a; color: #fff;">
            <h3 style="color: #c9a961;">طلب شراء جديد!</h3>
            <p><strong>العميل:</strong> ${customer.name}</p>
            <p><strong>الهاتف:</strong> ${customer.phone}</p>
            <p><strong>الإجمالي:</strong> $${calculatedTotal}</p>
            ${notes ? `<p><strong>ملاحظات:</strong> ${notes}</p>` : ''}
          </div>
        `
      });
    } catch (e) { console.log('Admin email error:', e.message); }

    })().catch(error=>console.error('Order notification failed:',error.message));

  } catch (error) {
    console.error('❌ Create Order Error:', error);
    res.status(500).json({ success: false, message: 'حدث خطأ أثناء حفظ الطلب' });
  }
});

// ==========================================
// 2. جلب جميع الطلبات (للأدمن فقط)
// ==========================================
router.get('/admin/orders', protect, admin, async (req, res) => {
  try {
    const orders = await Order.find({ type: 'purchase' })
      .sort({ createdAt: -1 })
      .limit(200);
    
    res.json({ success: true, orders });
  } catch (error) {
    console.error('❌ Fetch Orders Error:', error);
    res.status(500).json({ success: false, message: 'فشل جلب الطلبات' });
  }
});

// ==========================================
// 3. تحديث حالة الطلب (للأدمن)
// ==========================================
router.put('/admin/orders/:id/status', protect, admin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'processing', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'حالة غير صالحة' });
    }

    const order = await Order.findByIdAndUpdate(id, { status }, { new: true });
    if (!order) return res.status(404).json({ success: false, message: 'الطلب غير موجود' });

    console.log(`🔄 Order ${order.orderId} status -> ${status}`);
    res.json({ success: true, order });
  } catch (error) {
    console.error('❌ Update Status Error:', error);
    res.status(500).json({ success: false, message: 'فشل التحديث' });
  }
});

// ==========================================
// 4. حذف طلب (للأدمن)
// ==========================================
router.delete('/admin/orders/:id', protect, admin, async (req, res) => {
  try {
    const deleted = await Order.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'غير موجود' });
    
    res.json({ success: true, message: 'تم الحذف بنجاح' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'فشل الحذف' });
  }
});

router.get('/my',protect,async(req,res,next)=>{
 try{res.set('Cache-Control','no-store').json({success:true,orders:await Order.find({user:req.user._id}).sort({createdAt:-1})});}catch(e){next(e)}
});
router.get('/track/:orderId',async(req,res,next)=>{
 try{
  const order=await Order.findOne({orderId:req.params.orderId}).select('orderId status createdAt updatedAt');
  if(!order)return res.status(404).json({success:false,message:'الطلب غير موجود'});
  res.set('Cache-Control','no-store').json({success:true,order});
 }catch(e){next(e)}
});
router.get('/:orderId',optionalAuth,async(req,res,next)=>{
 try{
  const lookup=req.params.orderId;
  const order=await Order.findOne(/^[a-f0-9]{24}$/i.test(lookup)?{$or:[{orderId:lookup},{_id:lookup}]}:{orderId:lookup});
  if(!order)return res.status(404).json({success:false,message:'الطلب غير موجود'});
  if(req.user && (req.user.role==='admin'||String(order.user)===String(req.user._id))) return res.json({success:true,order});
  res.json({success:true,order:{orderId:order.orderId,status:order.status,createdAt:order.createdAt,items:[],total:undefined}});
 }catch(e){next(e)}
});
module.exports=router;
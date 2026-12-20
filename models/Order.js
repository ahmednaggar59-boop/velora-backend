const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  // ربط الطلب بالمستخدم لو كان مسجل دخول (اختياري)
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    default: null 
  },
  
  // رقم الطلب الفريد للعرض للعميل والأدمن
  orderId: { 
    type: String, 
    required: true, 
    unique: true 
  },

  // تفاصيل المنتجات في السلة
  items: [{
    productId: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, default: 1 },
    image: { type: String, default: '' }
  }],

  // بيانات العميل (حتى لو مش مسجل)
  customer: {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, default: '' }
  },

  // التفاصيل المالية والإدارية
  total: { type: Number, required: true },
  notes: { type: String, default: '' },
  couponCode: { type: String, default: null },
  subtotal: Number,
  discount: {type:Number,min:0},
  holdExpiresAt: Date,
  cancellationReason: String,
  adminNote: {type:String,select:false,maxlength:1500},
  refundRecorded: {type:Number,min:0,select:false},
  
  // Inventory is intentionally absent on historical orders.
  inventoryState: { type: String, enum: ['reserved','sold','released'] },
  accounting: {
    received: { type: Number, min: 0, default: undefined },
    cost: { type: Number, min: 0, default: undefined },
    fees: { type: Number, min: 0, default: undefined },
    recordedAt: Date
  },

  // حالة الطلب ونوعه
  status: { 
    type: String, 
    enum: ['pending', 'processing', 'completed', 'cancelled'], 
    default: 'pending' 
  },
  type: { 
    type: String, 
    enum: ['purchase', 'sell'], 
    default: 'purchase' 
  }

}, { 
  timestamps: true // يضيف createdAt و updatedAt أوتوماتيك
});

// فهرسة رقم الطلب لتسريع البحث والتتبع
// The unique orderId field already defines this index.
orderSchema.index({status:1,holdExpiresAt:1});
orderSchema.index({user:1,createdAt:-1});

module.exports = mongoose.model('Order', orderSchema);
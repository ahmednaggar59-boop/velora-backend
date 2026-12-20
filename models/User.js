const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'الاسم مطلوب'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'البريد الإلكتروني مطلوب'],
    unique: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'كلمة المرور مطلوبة'],
    minlength: 6,
    select: false
  },
  tokenVersion: {type:Number,default:0,select:false},
  resetHash: {type:String,select:false},
  resetUntil: {type:Date,select:false},
  loginChallenge: {type:String,select:false},
  loginHash: {type:String,select:false},
  loginUntil: {type:Date,select:false},
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  // ✅ إخفاء تحذيرات الكلمات المحجوزة مثل isNew
  suppressReservedKeysWarning: true 
});

// ===== تشفير الباسورد قبل الحفظ (للحسابات الجديدة) =====
userSchema.pre('save', async function(next) {
  // فقط شفر الباسورد إذا تم تعديله أو إذا كان جديداً
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// ===== دالة مقارنة الباسورد (الإصدار الذكي الآمن) =====
userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    // 1. لو الباسورد المخزن فاضي، ارجع false فوراً
    if (!this.password) {
      console.warn('⚠️ Password field is empty for user:', this.email);
      return false;
    }

    // 2. الكشف الذكي: هل الباسورد مشفر بـ bcrypt؟
    // توابع bcrypt المشفرة تبدأ دائماً بـ $2a$ أو $2b$
    const isHashed = this.password.startsWith('$2a$') || this.password.startsWith('$2b$');

    if (!isHashed) return false; // Reset legacy plaintext passwords securely.

    // ✅ حالة الحسابات الطبيعية (مشفر)
    return await bcrypt.compare(candidatePassword, this.password);
    
  } catch (error) {
    console.error('❌ Error in comparePassword method:', error.message);
    return false;
  }
};

userSchema.set('toJSON',{transform(doc,ret){for(const k of ['password','tokenVersion','resetHash','resetUntil','loginChallenge','loginHash','loginUntil'])delete ret[k];return ret;}});
module.exports = mongoose.model('User', userSchema);
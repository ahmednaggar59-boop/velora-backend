const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Coupon = require('./models/Coupon');

// ===== التصنيفات =====
const categories = [
  {
    name: 'حسابات فري فاير',
    slug: 'free-fire',
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400',
    description: 'حسابات Free Fire بمستويات مختلفة'
  },
  {
    name: 'حسابات ببجي',
    slug: 'pubg',
    image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=400',
    description: 'حسابات PUBG Mobile بمستويات وسكنات مختلفة'
  },
  {
    name: 'حسابات روبلوكس',
    slug: 'roblox',
    image: 'https://images.unsplash.com/photo-1614294148960-9aa740632a87?w=400',
    description: 'حسابات Roblox مع Robux وسكنات نادرة'
  },
  {
    name: 'حسابات أخرى',
    slug: 'other-games',
    image: 'https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=400',
    description: 'حسابات ألعاب أخرى (Fortnite, COD, etc.)'
  }
];

// ===== المنتجات =====
const products = [
  {
    name: 'حساب فري فاير - مستوى 50',
    slug: 'ff-level-50',
    price: 25,
    oldPrice: 35,
    images: ['https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800'],
    description: 'حساب Free Fire مستوى 50 مع سكنات نادرة',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: false,
    badge: 'sale',
    stock: 999,
    sizes: [],
    colors: [],
    features: ['المستوى: 50', 'سكنات نادرة: 15+', 'أسلحة مطورة: 10+', 'شخصيات: 8', 'تسليم فوري'],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب فري فاير - مستوى 70',
    slug: 'ff-level-70',
    price: 45,
    oldPrice: 60,
    images: ['https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800'],
    description: 'حساب Free Fire مستوى 70 مع سكنات أسطورية',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: true,
    badge: 'best',
    stock: 999,
    sizes: [],
    colors: [],
    features: ['المستوى: 70', 'سكنات أسطورية: 25+', 'أسلحة مطورة: 20+', 'شخصيات: 15', 'تسليم فوري'],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب فري فاير - مستوى 80 (بريميوم)',
    slug: 'ff-level-80',
    price: 75,
    oldPrice: 100,
    images: ['https://images.unsplash.com/photo-1614294148960-9aa740632a87?w=800'],
    description: 'حساب Free Fire مستوى 80 مع كل السكنات',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: true,
    badge: 'sale',
    stock: 999,
    sizes: [],
    colors: [],
    features: ['المستوى: 80', 'جميع السكنات النادرة', 'أسلحة مطورة: 30+', 'شخصيات: 20+', 'تسليم فوري'],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب ببجي - مستوى 60',
    slug: 'pubg-level-60',
    price: 30,
    oldPrice: 45,
    images: ['https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800'],
    description: 'حساب PUBG Mobile مستوى 60',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: false,
    badge: 'sale',
    stock: 999,
    sizes: [],
    colors: [],
    features: ['المستوى: 60', 'سكنات أسلحة: 20+', 'ملابس نادرة: 15+', 'سيارات: 5', 'تسليم فوري'],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب ببجي - مستوى 80',
    slug: 'pubg-level-80',
    price: 55,
    oldPrice: 75,
    images: ['https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800'],
    description: 'حساب PUBG Mobile مستوى 80 مع سكنات نادرة',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: true,
    badge: 'best',
    stock: 999,
    sizes: [],
    colors: [],
    features: ['المستوى: 80', 'سكنات أسلحة: 35+', 'ملابس نادرة: 25+', 'سيارات: 10', 'تسليم فوري'],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب ببجي - مستوى 100 (كونكر)',
    slug: 'pubg-level-100',
    price: 95,
    oldPrice: 130,
    images: ['https://images.unsplash.com/photo-1614294148960-9aa740632a87?w=800'],
    description: 'حساب PUBG Mobile مستوى 100 مع كل السكنات',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: true,
    badge: 'sale',
    stock: 999,
    sizes: [],
    colors: [],
    features: ['المستوى: 100', 'جميع السكنات النادرة', 'سكنات أسلحة: 50+', 'ملابس: 40+', 'تسليم فوري'],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب روبلوكس - 1000 Robux',
    slug: 'roblox-1000',
    price: 20,
    oldPrice: 30,
    images: ['https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800'],
    description: 'حساب Roblox مع 1000 Robux',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: false,
    badge: 'sale',
    stock: 999,
    sizes: [],
    colors: [],
    features: ['Robux: 1000', 'سكنات نادرة: 5+', 'ألعاب مفضلة: 10+', 'أصدقاء: 50+', 'تسليم فوري'],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب روبلوكس - 5000 Robux',
    slug: 'roblox-5000',
    price: 65,
    oldPrice: 90,
    images: ['https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800'],
    description: 'حساب Roblox مع 5000 Robux وسكنات نادرة',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: true,
    badge: 'best',
    stock: 999,
    sizes: [],
    colors: [],
    features: ['Robux: 5000', 'سكنات نادرة: 15+', 'ألعاب مفضلة: 20+', 'أصدقاء: 100+', 'تسليم فوري'],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب روبلوكس - 10000 Robux (بريميوم)',
    slug: 'roblox-10000',
    price: 110,
    oldPrice: 150,
    images: ['https://images.unsplash.com/photo-1614294148960-9aa740632a87?w=800'],
    description: 'حساب Roblox مع 10000 Robux وكل السكنات',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: true,
    badge: 'sale',
    stock: 999,
    sizes: [],
    colors: [],
    features: ['Robux: 10000', 'جميع السكنات النادرة', 'ألعاب مفضلة: 30+', 'أصدقاء: 200+', 'تسليم فوري'],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب فورتنايت - مستوى 100',
    slug: 'fortnite-level-100',
    price: 40,
    oldPrice: 55,
    images: ['https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=800'],
    description: 'حساب Fortnite مستوى 100 مع سكنات نادرة',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: false,
    badge: 'sale',
    stock: 999,
    sizes: [],
    colors: [],
    features: ['المستوى: 100', 'سكنات نادرة: 20+', 'أسلحة: 15+', 'Battle Pass: مكتمل', 'تسليم فوري'],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب Call of Duty Mobile',
    slug: 'cod-mobile',
    price: 35,
    oldPrice: 50,
    images: ['https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800'],
    description: 'حساب COD Mobile مع أسلحة مطورة',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: false,
    badge: 'sale',
    stock: 999,
    sizes: [],
    colors: [],
    features: ['المستوى: 150', 'أسلحة مطورة: 25+', 'شخصيات: 10+', 'Battle Pass: مكتمل', 'تسليم فوري'],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب Valorant - مستوى 50',
    slug: 'valorant-level-50',
    price: 50,
    oldPrice: 70,
    images: ['https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800'],
    description: 'حساب Valorant مستوى 50 مع سكنات نادرة',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: true,
    badge: 'best',
    stock: 999,
    sizes: [],
    colors: [],
    features: ['المستوى: 50', 'سكنات أسلحة: 15+', 'عملاء: 8', 'Battle Pass: مكتمل', 'تسليم فوري'],
    note: 'تسليم الحساب خلال 24 ساعة'
  }
];

// ===== دالة الـ Seed =====
async function seed() {
  try {
    console.log('🔄 جاري الاتصال بقاعدة البيانات...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ تم الاتصال بقاعدة البيانات بنجاح');

    console.log('\n⚠️  سيتم حذف جميع البيانات القديمة...\n');

    // مسح البيانات القديمة
    await User.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Coupon.deleteMany({});
    console.log('🗑️  تم مسح جميع البيانات القديمة');

    // إنشاء Admin User
    console.log('\n👤 جاري إنشاء مستخدم الأدمن...');
    const hashedPassword = await bcrypt.hash('qorixAdmin2026!', 10);
    await User.create({
      name: 'Qorix Admin',
      email: 'admin@qorix.com',
      phone: '962797140742',
      password: hashedPassword,
      role: 'admin'
    });
    console.log('✅ تم إنشاء مستخدم الأدمن');
    console.log('   Email: admin@qorix.com');
    console.log('   Password: qorixAdmin2026!');

    // إضافة التصنيفات
    console.log('\n📂 جاري إضافة التصنيفات...');
    const createdCategories = await Category.insertMany(categories);
    console.log(`✅ تم إضافة ${createdCategories.length} تصنيفات`);

    // ربط المنتجات بالتصنيفات
    console.log('\n🎮 جاري إضافة المنتجات...');
    const productsWithCategories = products.map((p, i) => ({
      ...p,
      categoryId: createdCategories[i % 4]._id
    }));

    await Product.insertMany(productsWithCategories);
    console.log(`✅ تم إضافة ${productsWithCategories.length} منتج`);

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🎉 تم تنفيذ الـ Seed بنجاح!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`👤 الأدمن: admin@qorix.com / qorixAdmin2026!`);
    console.log(`📂 التصنيفات: ${createdCategories.length}`);
    console.log(`🎮 المنتجات: ${productsWithCategories.length}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ خطأ في الـ Seed:', error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
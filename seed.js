const mongoose = require('mongoose');
const Product = require('./models/Product');
const Category = require('./models/Category');
const Coupon = require('./models/Coupon');
require('dotenv').config();

// ===== التصنيفات الجديدة =====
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

// ===== المنتجات الجديدة =====
const products = [
  // === Free Fire ===
  {
    name: 'حساب فري فاير - مستوى 50',
    slug: 'ff-level-50',
    price: 25,
    oldPrice: 35,
    categoryId: null,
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
    features: [
      'المستوى: 50',
      'سكنات نادرة: 15+',
      'أسلحة مطورة: 10+',
      'شخصيات: 8',
      'تسليم فوري'
    ],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب فري فاير - مستوى 70',
    slug: 'ff-level-70',
    price: 45,
    oldPrice: 60,
    categoryId: null,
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
    features: [
      'المستوى: 70',
      'سكنات أسطورية: 25+',
      'أسلحة مطورة: 20+',
      'شخصيات: 15',
      'تسليم فوري'
    ],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب فري فاير - مستوى 80 (بريميوم)',
    slug: 'ff-level-80',
    price: 75,
    oldPrice: 100,
    categoryId: null,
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
    features: [
      'المستوى: 80',
      'جميع السكنات النادرة',
      'أسلحة مطورة: 30+',
      'شخصيات: 20+',
      'تسليم فوري'
    ],
    note: 'تسليم الحساب خلال 24 ساعة'
  },

  // === PUBG ===
  {
    name: 'حساب ببجي - مستوى 60',
    slug: 'pubg-level-60',
    price: 30,
    oldPrice: 45,
    categoryId: null,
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
    features: [
      'المستوى: 60',
      'سكنات أسلحة: 20+',
      'ملابس نادرة: 15+',
      'سيارات: 5',
      'تسليم فوري'
    ],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب ببجي - مستوى 80',
    slug: 'pubg-level-80',
    price: 55,
    oldPrice: 75,
    categoryId: null,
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
    features: [
      'المستوى: 80',
      'سكنات أسلحة: 35+',
      'ملابس نادرة: 25+',
      'سيارات: 10',
      'تسليم فوري'
    ],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب ببجي - مستوى 100 (كونكر)',
    slug: 'pubg-level-100',
    price: 95,
    oldPrice: 130,
    categoryId: null,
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
    features: [
      'المستوى: 100',
      'جميع السكنات النادرة',
      'سكنات أسلحة: 50+',
      'ملابس: 40+',
      'تسليم فوري'
    ],
    note: 'تسليم الحساب خلال 24 ساعة'
  },

  // === Roblox ===
  {
    name: 'حساب روبلوكس - 1000 Robux',
    slug: 'roblox-1000',
    price: 20,
    oldPrice: 30,
    categoryId: null,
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
    features: [
      'Robux: 1000',
      'سكنات نادرة: 5+',
      'ألعاب مفضلة: 10+',
      'أصدقاء: 50+',
      'تسليم فوري'
    ],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب روبلوكس - 5000 Robux',
    slug: 'roblox-5000',
    price: 65,
    oldPrice: 90,
    categoryId: null,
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
    features: [
      'Robux: 5000',
      'سكنات نادرة: 15+',
      'ألعاب مفضلة: 20+',
      'أصدقاء: 100+',
      'تسليم فوري'
    ],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب روبلوكس - 10000 Robux (بريميوم)',
    slug: 'roblox-10000',
    price: 110,
    oldPrice: 150,
    categoryId: null,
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
    features: [
      'Robux: 10000',
      'جميع السكنات النادرة',
      'ألعاب مفضلة: 30+',
      'أصدقاء: 200+',
      'تسليم فوري'
    ],
    note: 'تسليم الحساب خلال 24 ساعة'
  },

  // === Other Games ===
  {
    name: 'حساب فورتنايت - مستوى 100',
    slug: 'fortnite-level-100',
    price: 40,
    oldPrice: 55,
    categoryId: null,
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
    features: [
      'المستوى: 100',
      'سكنات نادرة: 20+',
      'أسلحة: 15+',
      'Battle Pass: مكتمل',
      'تسليم فوري'
    ],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب Call of Duty Mobile',
    slug: 'cod-mobile',
    price: 35,
    oldPrice: 50,
    categoryId: null,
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
    features: [
      'المستوى: 150',
      'أسلحة مطورة: 25+',
      'شخصيات: 10+',
      'Battle Pass: مكتمل',
      'تسليم فوري'
    ],
    note: 'تسليم الحساب خلال 24 ساعة'
  },
  {
    name: 'حساب Valorant - مستوى 50',
    slug: 'valorant-level-50',
    price: 50,
    oldPrice: 70,
    categoryId: null,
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
    features: [
      'المستوى: 50',
      'سكنات أسلحة: 15+',
      'عملاء: 8',
      'Battle Pass: مكتمل',
      'تسليم فوري'
    ],
    note: 'تسليم الحساب خلال 24 ساعة'
  }
];

// ===== دالة الـ Seed =====
async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ تم الاتصال بقاعدة البيانات');

    console.log('\n⚠️  سيتم حذف جميع المنتجات والتصنيفات القديمة!\n');

    // مسح البيانات القديمة
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Coupon.deleteMany({});
    console.log('🗑️  تم مسح البيانات القديمة');

    // إضافة التصنيفات
    const createdCategories = await Category.insertMany(categories);
    console.log(`✅ تم إضافة ${createdCategories.length} تصنيفات`);

    // ربط المنتجات بالتصنيفات
    const productsWithCategories = products.map((p, i) => ({
      ...p,
      categoryId: createdCategories[i % 4]._id
    }));

    await Product.insertMany(productsWithCategories);
    console.log(`✅ تم إضافة ${productsWithCategories.length} منتج`);

    console.log('\n🎉 تم تنفيذ الـ Seed بنجاح!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📂 التصنيفات: ${createdCategories.length}`);
    console.log(`🎮 المنتجات: ${productsWithCategories.length}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ خطأ في الـ Seed:', error);
    process.exit(1);
  }
}

seed();
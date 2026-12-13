const mongoose = require('mongoose');
const Product = require('./models/Product');
const Category = require('./models/Category');
const Coupon = require('./models/Coupon');
require('dotenv').config();

// ===== التصنيفات =====
const categories = [
  {
    name: 'العناية بالبشرة',
    slug: 'skincare',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400',
    description: 'منتجات العناية بالبشرة من أشهر الماركات العالمية'
  },
  {
    name: 'المكياج',
    slug: 'makeup',
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400',
    description: 'أحدث منتجات المكياج والتجميل'
  },
  {
    name: 'العطور',
    slug: 'perfumes',
    image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=400',
    description: 'عطور فاخرة للرجال والنساء'
  },
  {
    name: 'العناية بالشعر',
    slug: 'haircare',
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400',
    description: 'منتجات العناية بالشعر وفرد الشعر'
  }
];

// ===== المنتجات =====
const products = [
  {
    name: 'CHANEL N°5 Eau de Parfum',
    slug: 'chanel-no5-eau-de-parfum',
    price: 1200,
    oldPrice: 1500,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1541643600914-78b084683601?w=400'],
    description: 'عطر شانيل الشهير، مزيج راقٍ من الياسمين والورد.',
    rating: 5,
    reviews: 200,
    featured: true,
    bestseller: true,
    badge: 'sale',
    stock: 50,
    sizes: [],
    colors: []
  },
  {
    name: 'Too Faced Better Than Sex Mascara',
    slug: 'too-faced-better-than-sex-mascara',
    price: 320,
    oldPrice: 400,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1631214524020-7e18db9a8f92?w=400'],
    description: 'ماسكارا تطويل وتكثيف الرموش.',
    rating: 4.8,
    reviews: 150,
    featured: true,
    bestseller: true,
    badge: 'best',
    stock: 80,
    sizes: [],
    colors: []
  },
  {
    name: 'NARS Blush - Orgasm',
    slug: 'nars-blush-orgasm',
    price: 380,
    oldPrice: 0,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=400'],
    description: 'أحمر خدود NARS الشهير بلمعة ذهبية.',
    rating: 4.7,
    reviews: 120,
    featured: true,
    bestseller: true,
    badge: 'best',
    stock: 60,
    sizes: [],
    colors: []
  },
  {
    name: 'كريم مرطب فاخر',
    slug: 'luxury-moisturizing-cream',
    price: 450,
    oldPrice: 600,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400'],
    description: 'كريم مرطب للبشرة الجافة والحساسة.',
    rating: 4.5,
    reviews: 95,
    featured: true,
    bestseller: false,
    badge: 'new',
    stock: 100,
    sizes: [],
    colors: []
  },
  {
    name: 'أحمر شفاه مات طويل الثبات',
    slug: 'long-lasting-matte-lipstick',
    price: 280,
    oldPrice: 350,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=400'],
    description: 'أحمر شفاه بتركيبة مات تدوم حتى 12 ساعة.',
    rating: 4.6,
    reviews: 85,
    featured: true,
    bestseller: false,
    badge: 'new',
    stock: 120,
    sizes: [],
    colors: [
      { name: 'أحمر', hex: '#c0392b' },
      { name: 'وردي', hex: '#e74c3c' },
      { name: 'بنفسجي', hex: '#8e44ad' }
    ]
  },
  {
    name: 'سيروم فيتامين سي لتفتيح البشرة',
    slug: 'vitamin-c-brightening-serum',
    price: 520,
    oldPrice: 700,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=400'],
    description: 'سيروم فيتامين سي المركز لتفتيح البشرة.',
    rating: 4.9,
    reviews: 180,
    featured: true,
    bestseller: true,
    badge: 'sale',
    stock: 70,
    sizes: [],
    colors: []
  },
  {
    name: 'باليت ظلال العيون 12 لون',
    slug: '12-color-eyeshadow-palette',
    price: 650,
    oldPrice: 800,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=400'],
    description: 'باليت ظلال عيون احترافي 12 لون.',
    rating: 4.7,
    reviews: 110,
    featured: true,
    bestseller: true,
    badge: 'sale',
    stock: 45,
    sizes: [],
    colors: []
  },
  {
    name: 'شامبو مغذي للشعر الجاف',
    slug: 'nourishing-shampoo-dry-hair',
    price: 220,
    oldPrice: 0,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=400'],
    description: 'شامبو طبيعي مغذي للشعر الجاف.',
    rating: 4.4,
    reviews: 75,
    featured: false,
    bestseller: true,
    badge: 'best',
    stock: 150,
    sizes: [],
    colors: []
  },
  {
    name: 'كريم أساس فل كفر',
    slug: 'full-coverage-foundation',
    price: 380,
    oldPrice: 480,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1590156546946-ce55a12a6a5d?w=400'],
    description: 'كريم أساس بتغطية كاملة وثبات عالي.',
    rating: 4.8,
    reviews: 140,
    featured: true,
    bestseller: true,
    badge: 'sale',
    stock: 90,
    sizes: [],
    colors: [
      { name: 'فاتح', hex: '#f5d0b5' },
      { name: 'متوسط', hex: '#d4a574' },
      { name: 'داكن', hex: '#8d5524' }
    ]
  },
  {
    name: 'عطر رجالي فاخر',
    slug: 'luxury-mens-perfume',
    price: 950,
    oldPrice: 1200,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=400'],
    description: 'عطر رجالي فاخر بنفحات خشبية وعنبرية.',
    rating: 4.6,
    reviews: 90,
    featured: true,
    bestseller: false,
    badge: 'new',
    stock: 40,
    sizes: [],
    colors: []
  },
  {
    name: 'بلسم ترطيب للشعر',
    slug: 'hair-moisturizing-conditioner',
    price: 180,
    oldPrice: 250,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=400'],
    description: 'بلسم مرطب للشعر الجاف.',
    rating: 4.3,
    reviews: 60,
    featured: false,
    bestseller: false,
    badge: 'sale',
    stock: 200,
    sizes: [],
    colors: []
  },
  {
    name: 'ماسك للوجه بالطين',
    slug: 'clay-face-mask',
    price: 290,
    oldPrice: 0,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1570194065650-d99fb4bedf0a?w=400'],
    description: 'ماسك طين طبيعي لتنظيف البشرة.',
    rating: 4.5,
    reviews: 70,
    featured: false,
    bestseller: true,
    badge: 'best',
    stock: 110,
    sizes: [],
    colors: []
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
      categoryId: createdCategories[i % createdCategories.length]._id
    }));

    await Product.insertMany(productsWithCategories);
    console.log(`✅ تم إضافة ${productsWithCategories.length} منتج`);

    // إضافة كود الخصم
    try {
      const existingCoupon = await Coupon.findOne({ code: 'BEAUTY15' });
      if (!existingCoupon) {
        await Coupon.create({
          code: 'BEAUTY15',
          type: 'percentage',
          value: 15,
          minOrder: 200,
          maxDiscount: 100,
          usageLimit: 1000,
          usedCount: 0,
          isActive: true,
          expiryDate: new Date('2027-12-31')
        });
        console.log('✅ تم إضافة كود الخصم: BEAUTY15');
      } else {
        console.log('⚠️  كود الخصم BEAUTY15 موجود بالفعل');
      }
    } catch (error) {
      console.log('⚠️  لم يتم إضافة كود الخصم:', error.message);
    }

    console.log('\n🎉 تم تنفيذ الـ Seed بنجاح!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📂 التصنيفات: ${createdCategories.length}`);
    console.log(`🛍️  المنتجات: ${productsWithCategories.length}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ خطأ في الـ Seed:', error);
    process.exit(1);
  }
}

seed();
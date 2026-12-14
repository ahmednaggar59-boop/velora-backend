const mongoose = require('mongoose');
const Product = require('./models/Product');
const Category = require('./models/Category');
const Coupon = require('./models/Coupon');
require('dotenv').config();

// ===== التصنيفات الجديدة =====
const categories = [
  {
    name: 'باقات المواقع التعريفية',
    slug: 'website-packages',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400',
    description: 'مواقع تعريفية احترافية للشركات والأعمال'
  },
  {
    name: 'باقات المتاجر الإلكترونية',
    slug: 'ecommerce-packages',
    image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=400',
    description: 'متاجر إلكترونية متكاملة للبيع أونلاين'
  },
  {
    name: 'خدمات إضافية',
    slug: 'additional-services',
    image: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=400',
    description: 'خدمات إضافية لتحسين متجرك'
  }
];

// ===== الباقات الستة =====
const products = [
  // === باقات المواقع التعريفية ===
  {
    name: 'الباقة الأساسية - مواقع تعريفية',
    slug: 'basic-website-package',
    price: 24.99,
    oldPrice: 30,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800'],
    description: 'مناسبة للأفراد والمشاريع الصغيرة. تصميم موقع إلكتروني بسيط مع صفحة رئيسية احترافية وتصميم متجاوب.',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: false,
    badge: 'sale',
    stock: 999,
    sizes: [],
    colors: [],
    features: [
      'تصميم موقع إلكتروني بسيط',
      'صفحة رئيسية احترافية',
      'تصميم متجاوب مع الهاتف والكمبيوتر',
      'إضافة معلومات المشروع والخدمات',
      'صفحة تواصل معنا',
      'ربط واتساب',
      'ربط خرائط Google عند الحاجة',
      'تسليم الموقع جاهزاً للنشر'
    ],
    note: 'لا تشمل الاستضافة أو الدومين أو الصيانة المستمرة'
  },
  {
    name: 'الباقة الاحترافية - مواقع تعريفية',
    slug: 'professional-website-package',
    price: 39.99,
    oldPrice: 50,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1467232004584-a241de8bcf5d?w=800'],
    description: 'مناسبة للشركات والمشاريع التي تريد حضوراً احترافياً. كل مميزات الباقة الأساسية مع صفحات إضافية وتحسين SEO.',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: true,
    badge: 'best',
    stock: 999,
    sizes: [],
    colors: [],
    features: [
      'كل مميزات الباقة الأساسية',
      'تصميم حتى 5 صفحات داخلية',
      'تصميم مخصص حسب هوية المشروع',
      'نموذج تواصل إلكتروني',
      'تحسين أساسي لمحركات البحث SEO',
      'ربط Google Analytics',
      'إضافة روابط حسابات السوشيال ميديا',
      'تحسين سرعة وأداء الموقع بشكل أساسي',
      'تعديلان بعد التسليم',
      'دعم فني لمدة 30 يوماً'
    ],
    note: 'الدومين والاستضافة ورسوم بوابات الدفع غير مشمولة'
  },
  {
    name: 'الباقة المتكاملة - مواقع تعريفية',
    slug: 'premium-website-package',
    price: 79.99,
    oldPrice: 99,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1547658719-da2b51169166?w=800'],
    description: 'مناسبة للشركات والعلامات التجارية. تصميم مخصص بالكامل مع SEO متقدم ودعم فني 90 يوم.',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: true,
    badge: 'sale',
    stock: 999,
    sizes: [],
    colors: [],
    features: [
      'كل مميزات الباقة الاحترافية',
      'تصميم حتى 10 صفحات داخلية',
      'تصميم مخصص بالكامل',
      'تحسين SEO متقدم نسبياً',
      'ربط أدوات التحليل والتتبع',
      'إضافة مدونة أو قسم أخبار',
      'نماذج طلبات واستفسارات متقدمة',
      'تحسين الأداء والسرعة',
      '5 تعديلات بعد التسليم',
      'دعم فني لمدة 90 يوماً',
      'جلسة تدريب على إدارة الموقع'
    ],
    note: 'الدومين والاستضافة ورسوم بوابات الدفع غير مشمولة'
  },
  
  // === باقات المتاجر الإلكترونية ===
  {
    name: 'الباقة الأساسية - متاجر إلكترونية',
    slug: 'basic-ecommerce-package',
    price: 35,
    oldPrice: 55,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800'],
    description: 'إنشاء متجر إلكتروني متكامل تقنياً مع سلة مشتريات ولوحة تحكم.',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: false,
    badge: 'sale',
    stock: 999,
    sizes: [],
    colors: [],
    features: [
      'تصميم واجهة رئيسية أساسية',
      'صفحات المنتجات والتصنيفات',
      'سلة المشتريات وإتمام الطلب',
      'لوحة تحكم خاصة بالمتجر',
      'تصميم متوافق مع الهاتف والكمبيوتر'
    ],
    note: 'الدومين والاستضافة ورسوم بوابات الدفع غير مشمولة'
  },
  {
    name: 'الباقة الاحترافية - متاجر إلكترونية',
    slug: 'professional-ecommerce-package',
    price: 65,
    oldPrice: 70,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1556742111-a301076d9d18?w=800'],
    description: 'متجر إلكتروني جاهز للبيع مع تصميم احترافي وإضافة 20 منتج.',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: true,
    badge: 'best',
    stock: 999,
    sizes: [],
    colors: [],
    features: [
      'تصميم احترافي ومخصص',
      'إضافة أول 20 منتجاً',
      'إعداد طرق الدفع والتوصيل المتاحة',
      'تجهيز جميع الصفحات الأساسية',
      'تدريب كامل على لوحة التحكم',
      '6 عمليات صيانة خلال 6 أشهر',
      'دعم فني لمدة 6 أشهر'
    ],
    note: 'الدومين والاستضافة ورسوم بوابات الدفع غير مشمولة'
  },
  {
    name: 'الباقة المتكاملة - متاجر إلكترونية',
    slug: 'premium-ecommerce-package',
    price: 90,
    oldPrice: 130,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1556742393-d75f468bfcb0?w=800'],
    description: 'متجر إلكتروني متكامل بتصميم احترافي مع 50 منتج ودعم فني سنة كاملة.',
    rating: 5,
    reviews: 0,
    featured: true,
    bestseller: true,
    badge: 'sale',
    stock: 999,
    sizes: [],
    colors: [],
    features: [
      'إضافة أول 50 منتجاً',
      'إعداد الدفع والتوصيل',
      'تجهيز حسابات سوشيال ميديا (منصتان)',
      'ربط المتجر بحسابات التواصل',
      'إضافة منتجات جديدة خلال مدة الاشتراك',
      'تعديلات على المحتوى والتصميم',
      'صيانة ودعم فني لمدة سنة كاملة'
    ],
    note: 'الدومين والاستضافة ورسوم بوابات الدفع غير مشمولة'
  }
];

// ===== الخدمات الإضافية =====
const additionalServices = [
  {
    name: 'إضافة 10 منتجات إضافية',
    slug: 'add-10-products',
    price: 0,
    oldPrice: 0,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1553877522-43269d4ea984?w=400'],
    description: 'إضافة 10 منتجات إضافية لمتجرك',
    rating: 5,
    reviews: 0,
    featured: false,
    bestseller: false,
    badge: '',
    stock: 999,
    sizes: [],
    colors: []
  },
  {
    name: 'شراء دومين واستضافة',
    slug: 'domain-hosting',
    price: 0,
    oldPrice: 0,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=400'],
    description: 'شراء دومين واستضافة سنوية',
    rating: 5,
    reviews: 0,
    featured: false,
    bestseller: false,
    badge: '',
    stock: 999,
    sizes: [],
    colors: []
  },
  {
    name: 'ربط بوابة دفع إلكتروني',
    slug: 'payment-gateway',
    price: 0,
    oldPrice: 0,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1556742044-3c52d6e88c62?w=400'],
    description: 'ربط بوابة دفع إلكتروني آمنة',
    rating: 5,
    reviews: 0,
    featured: false,
    bestseller: false,
    badge: '',
    stock: 999,
    sizes: [],
    colors: []
  },
  {
    name: 'تصميم شعار وهوية بصرية',
    slug: 'logo-branding',
    price: 0,
    oldPrice: 0,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1626785774573-4b799315345d?w=400'],
    description: 'تصميم شعار احترافي وهوية بصرية كاملة',
    rating: 5,
    reviews: 0,
    featured: false,
    bestseller: false,
    badge: '',
    stock: 999,
    sizes: [],
    colors: []
  },
  {
    name: 'إدارة حسابات السوشيال ميديا',
    slug: 'social-media-management',
    price: 0,
    oldPrice: 0,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=400'],
    description: 'إدارة احترافية لحسابات السوشيال ميديا',
    rating: 5,
    reviews: 0,
    featured: false,
    bestseller: false,
    badge: '',
    stock: 999,
    sizes: [],
    colors: []
  },
  {
    name: 'كتابة محتوى احترافي',
    slug: 'content-writing',
    price: 0,
    oldPrice: 0,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1455390582262-044cdead277a?w=400'],
    description: 'كتابة محتوى احترافي لمتجرك',
    rating: 5,
    reviews: 0,
    featured: false,
    bestseller: false,
    badge: '',
    stock: 999,
    sizes: [],
    colors: []
  },
  {
    name: 'صيانة شهرية بعد انتهاء الباقة',
    slug: 'monthly-maintenance',
    price: 0,
    oldPrice: 0,
    categoryId: null,
    images: ['https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=400'],
    description: 'صيانة شهرية مستمرة لمتجرك',
    rating: 5,
    reviews: 0,
    featured: false,
    bestseller: false,
    badge: '',
    stock: 999,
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

    // ربط الباقات بالتصنيفات
    const productsWithCategories = products.map((p, i) => ({
      ...p,
      categoryId: createdCategories[i % 2]._id // أول 3 للمواقع، آخر 3 للمتاجر
    }));

    await Product.insertMany(productsWithCategories);
    console.log(`✅ تم إضافة ${productsWithCategories.length} باقة`);

    // إضافة الخدمات الإضافية
    const servicesWithCategories = additionalServices.map(s => ({
      ...s,
      categoryId: createdCategories[2]._id // تصنيف الخدمات الإضافية
    }));

    await Product.insertMany(servicesWithCategories);
    console.log(`✅ تم إضافة ${servicesWithCategories.length} خدمة إضافية`);

    // إضافة كود الخصم
    try {
      const existingCoupon = await Coupon.findOne({ code: 'STORIQ20' });
      if (!existingCoupon) {
        await Coupon.create({
          code: 'STORIQ20',
          type: 'percentage',
          value: 20,
          minOrder: 50,
          maxDiscount: 50,
          usageLimit: 1000,
          usedCount: 0,
          isActive: true,
          expiryDate: new Date('2027-12-31')
        });
        console.log('✅ تم إضافة كود الخصم: STORIQ20');
      } else {
        console.log('⚠️  كود الخصم STORIQ20 موجود بالفعل');
      }
    } catch (error) {
      console.log('⚠️  لم يتم إضافة كود الخصم:', error.message);
    }

    console.log('\n🎉 تم تنفيذ الـ Seed بنجاح!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📂 التصنيفات: ${createdCategories.length}`);
    console.log(`🛍️  الباقات: ${productsWithCategories.length}`);
    console.log(`⚙️  الخدمات الإضافية: ${servicesWithCategories.length}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ خطأ في الـ Seed:', error);
    process.exit(1);
  }
}

seed();
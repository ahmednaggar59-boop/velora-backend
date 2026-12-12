const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Coupon = require('./models/Coupon');

dotenv.config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');

    await User.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Coupon.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // 1️⃣ Admin
    const admin = await User.create({
      name: process.env.ADMIN_NAME || 'المدير',
      email: process.env.ADMIN_EMAIL || 'admin@velora.com',
      password: process.env.ADMIN_PASSWORD || 'admin123',
      phone: process.env.ADMIN_PHONE || '01000000000',
      role: 'admin',
      address: 'القاهرة، مصر'
    });
    console.log('✅ Admin user created');
    console.log(`   Email: ${admin.email}`);
    console.log(`   Password: ${process.env.ADMIN_PASSWORD || 'admin123'}`);

    // 2️⃣ Categories
    const categories = await Category.insertMany([
      { name: 'العناية بالبشرة', slug: 'skincare', image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&q=80', description: 'منتجات العناية بالبشرة من أفضل الماركات العالمية' },
      { name: 'المكياج', slug: 'makeup', image: 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=600&q=80', description: 'مستحضرات التجميل والمكياج الاحترافي' },
      { name: 'العطور', slug: 'perfumes', image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=600&q=80', description: 'عطور فاخرة للرجال والنساء' },
      { name: 'العناية بالشعر', slug: 'haircare', image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600&q=80', description: 'شامبو، بلسم، ومنتجات العناية بالشعر' },
      { name: 'العناية بالجسم', slug: 'bodycare', image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=600&q=80', description: 'لوشن، صابون، ومنتجات العناية بالجسم' },
      { name: 'أدوات التجميل', slug: 'tools', image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&q=80', description: 'فرش، أدوات، وإكسسوارات التجميل' }
    ]);
    console.log('✅ Categories created');

    // 3️⃣ Products (نستخدم create بدلاً من insertMany عشان الـ slug يتولد)
    const productsData = [
      { name: 'سيروم فيتامين سي المركز', categoryId: categories[0]._id, price: 899, oldPrice: 1200, description: 'سيروم فيتامين سي بتركيز 20% لتفتيح البشرة وتوحيد لونها. يحتوي على حمض الهيالورونيك لترطيب عميق، وفيتامين E لمكافحة التجاعيد. مناسب لجميع أنواع البشرة.', images: ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&q=80'], sizes: ['30ml', '50ml'], colors: [{ name: 'شفاف', hex: '#f5f0e8' }], stock: 45, rating: 4.9, reviews: 324, badge: 'sale', featured: true, bestseller: true },
      { name: 'كريم أساس فاخر', categoryId: categories[1]._id, price: 699, oldPrice: 0, description: 'كريم أساس بتركيبة خفيفة وطبيعية، تغطية متوسطة إلى كاملة تدوم حتى 16 ساعة. غني بمضادات الأكسدة وفيتامينات تغذي البشرة.', images: ['https://images.unsplash.com/photo-1631214540242-3cd8c4b0b3b8?w=800&q=80'], sizes: ['20ml', '30ml'], colors: [{ name: 'بيج فاتح', hex: '#f5e6d3' }, { name: 'بيج متوسط', hex: '#e8c9a0' }, { name: 'بيج غامق', hex: '#c9a077' }], stock: 60, rating: 4.8, reviews: 456, badge: 'best', featured: true, bestseller: true },
      { name: 'عطر نسائي فاخر', categoryId: categories[2]._id, price: 1899, oldPrice: 2400, description: 'عطر نسائي فاخر بنفحات الورد والياسمين مع قاعدة من المسك والعنبر. تركيز عالي يدوم طوال اليوم. زجاجة أنيقة بتصميم فرنسي كلاسيكي.', images: ['https://images.unsplash.com/photo-1541643600914-78b084683601?w=800&q=80'], sizes: ['50ml', '100ml'], colors: [{ name: 'ذهبي', hex: '#c9a961' }], stock: 25, rating: 4.9, reviews: 189, badge: 'sale', featured: true, bestseller: true },
      { name: 'شامبو بالكيراتين', categoryId: categories[3]._id, price: 449, oldPrice: 0, description: 'شامبو غني بالكيراتين الطبيعي وزيت الأرغان لتقوية الشعر وإصلاح التلف. خالٍ من السلفات والبارابين. مناسب للشعر المصبوغ والمعالج.', images: ['https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=800&q=80'], sizes: ['250ml', '500ml'], colors: [{ name: 'أبيض', hex: '#ffffff' }], stock: 80, rating: 4.7, reviews: 267, badge: 'new', bestseller: true, isNew: true },
      { name: 'لوشن مرطب للجسم', categoryId: categories[4]._id, price: 349, oldPrice: 450, description: 'لوشن مرطب فاخر بزبدة الشيا وزيت جوز الهند. يرطب البشرة لمدة 48 ساعة ويتركها ناعمة ومعطرة برائحة الفانيليا.', images: ['https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&q=80'], sizes: ['200ml', '400ml'], colors: [{ name: 'كريمي', hex: '#f5e6d3' }], stock: 100, rating: 4.6, reviews: 345, badge: 'sale', featured: true, bestseller: false },
      { name: 'طقم فرش مكياج احترافي', categoryId: categories[5]._id, price: 799, oldPrice: 0, description: 'طقم فرش مكياج احترافي من 12 قطعة بشعيرات طبيعية ناعمة. مقابض خشبية فاخرة مع حافظة جلدية أنيقة.', images: ['https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80'], sizes: [], colors: [{ name: 'ذهبي', hex: '#c9a961' }, { name: 'وردي', hex: '#ffc0cb' }], stock: 40, rating: 4.8, reviews: 178, badge: 'best', featured: true, bestseller: true },
      { name: 'كريم واقي من الشمس', categoryId: categories[0]._id, price: 599, oldPrice: 0, description: 'كريم واقي من الشمس بعامل حماية SPF 50+ PA++++. تركيبة خفيفة غير دهنية، مقاومة للماء والعرق. مناسب للاستخدام اليومي.', images: ['https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&q=80'], sizes: ['50ml', '100ml'], colors: [{ name: 'أبيض', hex: '#ffffff' }], stock: 120, rating: 4.7, reviews: 412, badge: 'new', featured: false, bestseller: true },
      { name: 'أحمر شفاه مات', categoryId: categories[1]._id, price: 299, oldPrice: 399, description: 'أحمر شفاه بتركيبة مات فاخرة تدوم حتى 12 ساعة. غني بزيت الجوجوبا وفيتامين E لترطيب الشفاه ومنع التشقق.', images: ['https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&q=80'], sizes: [], colors: [{ name: 'أحمر', hex: '#c0392b' }, { name: 'وردي', hex: '#e91e63' }, { name: 'بني', hex: '#8b4513' }, { name: 'بوردو', hex: '#722f37' }], stock: 150, rating: 4.8, reviews: 567, badge: 'sale', featured: true, bestseller: true },
      { name: 'باليت ظلال عيون', categoryId: categories[1]._id, price: 899, oldPrice: 1100, description: 'باليت ظلال عيون بـ 18 لون من الدرجات الطبيعية والدخانية. تركيبة غنية بالألوان سهلة الدمج والتوزيع.', images: ['https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800&q=80'], sizes: [], colors: [{ name: 'نيود', hex: '#e8c9a0' }, { name: 'دخاني', hex: '#4a4a4a' }], stock: 55, rating: 4.9, reviews: 289, badge: 'sale', featured: true, bestseller: true },
      { name: 'ماسكرا تطويل وتكثيف', categoryId: categories[1]._id, price: 399, oldPrice: 0, description: 'ماسكرا بفرشاة مبتكرة لتطويل وتكثيف الرموش. تركيبة مقاومة للماء والتلطخ. تدوم حتى 24 ساعة بدون تكتل.', images: ['https://images.unsplash.com/photo-1631214540242-3cd8c4b0b3b8?w=800&q=80'], sizes: [], colors: [{ name: 'أسود', hex: '#000000' }, { name: 'بني', hex: '#4a2c2a' }], stock: 90, rating: 4.6, reviews: 378, badge: 'best', featured: false, bestseller: true },
      { name: 'زيت أرغان للشعر', categoryId: categories[3]._id, price: 549, oldPrice: 700, description: 'زيت أرغان مغربي أصلي 100% معصور على البارد. يغذي الشعر من الجذور للأطراف ويعالج التقصف والهيشان.', images: ['https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80'], sizes: ['50ml', '100ml'], colors: [{ name: 'ذهبي', hex: '#c9a961' }], stock: 70, rating: 4.8, reviews: 234, badge: 'sale', featured: false, bestseller: false },
      { name: 'عطر رجالي فاخر', categoryId: categories[2]._id, price: 1599, oldPrice: 0, description: 'عطر رجالي فاخر بنفحات خشبية وتوابل شرقية. قاعدة من العود والمسك مع لمسات من البرغموت والحمضيات.', images: ['https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80'], sizes: ['50ml', '100ml'], colors: [{ name: 'أسود', hex: '#000000' }], stock: 35, rating: 4.9, reviews: 156, badge: 'new', featured: true, bestseller: true },
      { name: 'غسول وجه بالرغوة', categoryId: categories[0]._id, price: 299, oldPrice: 0, description: 'غسول وجه برغوة ناعمة ينظف البشرة بعمق دون تجفيفها. غني بمستخلص الشاي الأخضر والصبار.', images: ['https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=800&q=80'], sizes: ['150ml', '250ml'], colors: [{ name: 'أبيض', hex: '#ffffff' }], stock: 110, rating: 4.5, reviews: 289, badge: '', featured: false, bestseller: false },
      { name: 'مقشر جسم بالسكر', categoryId: categories[4]._id, price: 249, oldPrice: 349, description: 'مقشر جسم طبيعي بحبيبات السكر وزيت اللوز الحلو. يقشر البشرة بلطف ويزيل الخلايا الميتة.', images: ['https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=800&q=80'], sizes: ['200g', '400g'], colors: [{ name: 'وردي', hex: '#ffc0cb' }], stock: 85, rating: 4.7, reviews: 198, badge: 'sale', featured: false, bestseller: false },
      { name: 'كريم عيون مضاد للتجاعيد', categoryId: categories[0]._id, price: 799, oldPrice: 0, description: 'كريم عيون متطور بمركب الريتينول والببتيدات. يقلل من الهالات السوداء والانتفاخات والخطوط الدقيقة.', images: ['https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=800&q=80'], sizes: ['15ml', '30ml'], colors: [{ name: 'أبيض', hex: '#ffffff' }], stock: 50, rating: 4.8, reviews: 167, badge: 'new', featured: true, bestseller: false },
      { name: 'كونسيلر سائل', categoryId: categories[1]._id, price: 349, oldPrice: 450, description: 'كونسيلر سائل بتركيبة كريمية خفيفة تغطي العيوب والهالات السوداء. مقاوم للماء والتلطخ.', images: ['https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80'], sizes: [], colors: [{ name: 'فاتح', hex: '#f5e6d3' }, { name: 'متوسط', hex: '#e8c9a0' }, { name: 'غامق', hex: '#c9a077' }], stock: 95, rating: 4.6, reviews: 312, badge: 'sale', featured: false, bestseller: true },
      { name: 'بلسم شعر بالبروتين', categoryId: categories[3]._id, price: 399, oldPrice: 0, description: 'بلسم شعر غني بالبروتين وفيتامين B5 لتقوية الشعر وإصلاح التلف. يترك الشعر ناعماً ولامعاً.', images: ['https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=800&q=80'], sizes: ['250ml', '500ml'], colors: [{ name: 'أبيض', hex: '#ffffff' }], stock: 75, rating: 4.7, reviews: 223, badge: '', featured: false, bestseller: false },
      { name: 'صابون طبيعي بزيت الزيتون', categoryId: categories[4]._id, price: 149, oldPrice: 0, description: 'صابون طبيعي مصنوع يدوياً من زيت الزيتون البكر وزبدة الشيا. ينظف ويرطب البشرة بلطف.', images: ['https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=800&q=80'], sizes: ['100g', '200g'], colors: [{ name: 'كريمي', hex: '#f5e6d3' }], stock: 200, rating: 4.5, reviews: 445, badge: '', featured: false, bestseller: false },
      { name: 'بودرة تثبيت شفافة', categoryId: categories[1]._id, price: 449, oldPrice: 599, description: 'بودرة تثبيت شفافة خفيفة الوزن تثبت المكياج لساعات طويلة. تمتص الزيوت الزائدة وتعطي مظهراً طبيعياً.', images: ['https://images.unsplash.com/photo-1583241800698-e8ab01830a07?w=800&q=80'], sizes: ['8g', '15g'], colors: [{ name: 'شفاف', hex: '#f5f0e8' }], stock: 65, rating: 4.7, reviews: 278, badge: 'sale', featured: false, bestseller: false },
      { name: 'سيروم حمض الهيالورونيك', categoryId: categories[0]._id, price: 749, oldPrice: 0, description: 'سيروم حمض الهيالورونيك بتركيز 3% لترطيب عميق وملء الخطوط الدقيقة. يمتص بسرعة ولا يترك أثر دهني.', images: ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&q=80'], sizes: ['30ml', '50ml'], colors: [{ name: 'شفاف', hex: '#f5f0e8' }], stock: 55, rating: 4.9, reviews: 398, badge: 'best', featured: true, bestseller: true }
    ];

    // ✅ نستخدم create بدلاً من insertMany عشان الـ slug يتولد تلقائياً
    for (const productData of productsData) {
      await Product.create(productData);
    }
    console.log('✅ Products created (20 products)');

    // 4️⃣ Coupons
    const coupons = await Coupon.insertMany([
      { code: 'VELORA10', discount: 10, isActive: true },
      { code: 'VELORA20', discount: 20, isActive: true },
      { code: 'BEAUTY15', discount: 15, isActive: true }
    ]);
    console.log('✅ Coupons created');

    console.log('\n🎉 Seed completed successfully!');
    console.log('📧 Admin login:');
    console.log(`   Email: ${admin.email}`);
    console.log(`   Password: ${process.env.ADMIN_PASSWORD || 'admin123'}`);
    console.log('\n🎟️ Available coupons:');
    coupons.forEach(c => console.log(`   ${c.code} - ${c.discount}%`));

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seedData();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Coupon = require('./models/Coupon');

const categories = [
  { name:'حسابات فري فاير', slug:'free-fire', image:'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400', description:'حسابات Free Fire بمستويات مختلفة' },
  { name:'حسابات ببجي', slug:'pubg', image:'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=400', description:'حسابات PUBG Mobile بمستويات وسكنات' },
  { name:'حسابات روبلوكس', slug:'roblox', image:'https://images.unsplash.com/photo-1614294148960-9aa740632a87?w=400', description:'حسابات Roblox مع Robux وسكنات نادرة' },
  { name:'حسابات أخرى', slug:'other-games', image:'https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=400', description:'حسابات Fortnite, COD, Valorant والمزيد' }
];

const products = [
  { name:'حساب فري فاير - مستوى 50', slug:'ff-level-50', price:25, oldPrice:35, cat:0, images:['https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800'], description:'حساب Free Fire مستوى 50 مع سكنات نادرة', featured:true, bestseller:false, badge:'sale', features:['المستوى: 50','سكنات نادرة: 15+','أسلحة مطورة: 10+','شخصيات: 8','تسليم فوري'] },
  { name:'حساب فري فاير - مستوى 70', slug:'ff-level-70', price:45, oldPrice:60, cat:0, images:['https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800'], description:'حساب Free Fire مستوى 70 مع سكنات أسطورية', featured:true, bestseller:true, badge:'best', features:['المستوى: 70','سكنات أسطورية: 25+','أسلحة مطورة: 20+','شخصيات: 15','تسليم فوري'] },
  { name:'حساب فري فاير - مستوى 80 (بريميوم)', slug:'ff-level-80', price:75, oldPrice:100, cat:0, images:['https://images.unsplash.com/photo-1614294148960-9aa740632a87?w=800'], description:'حساب Free Fire مستوى 80 مع كل السكنات', featured:true, bestseller:true, badge:'sale', features:['المستوى: 80','جميع السكنات النادرة','أسلحة مطورة: 30+','شخصيات: 20+','تسليم فوري'] },
  { name:'حساب ببجي - مستوى 60', slug:'pubg-level-60', price:30, oldPrice:45, cat:1, images:['https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800'], description:'حساب PUBG Mobile مستوى 60', featured:true, bestseller:false, badge:'sale', features:['المستوى: 60','سكنات أسلحة: 20+','ملابس نادرة: 15+','سيارات: 5','تسليم فوري'] },
  { name:'حساب ببجي - مستوى 80', slug:'pubg-level-80', price:55, oldPrice:75, cat:1, images:['https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800'], description:'حساب PUBG Mobile مستوى 80 مع سكنات نادرة', featured:true, bestseller:true, badge:'best', features:['المستوى: 80','سكنات أسلحة: 35+','ملابس نادرة: 25+','سيارات: 10','تسليم فوري'] },
  { name:'حساب ببجي - مستوى 100 (كونكر)', slug:'pubg-level-100', price:95, oldPrice:130, cat:1, images:['https://images.unsplash.com/photo-1614294148960-9aa740632a87?w=800'], description:'حساب PUBG Mobile مستوى 100 مع كل السكنات', featured:true, bestseller:true, badge:'sale', features:['المستوى: 100','جميع السكنات النادرة','سكنات أسلحة: 50+','ملابس: 40+','تسليم فوري'] },
  { name:'حساب روبلوكس - 1000 Robux', slug:'roblox-1000', price:20, oldPrice:30, cat:2, images:['https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800'], description:'حساب Roblox مع 1000 Robux', featured:true, bestseller:false, badge:'sale', features:['Robux: 1000','سكنات نادرة: 5+','ألعاب مفضلة: 10+','تسليم فوري'] },
  { name:'حساب روبلوكس - 5000 Robux', slug:'roblox-5000', price:65, oldPrice:90, cat:2, images:['https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800'], description:'حساب Roblox مع 5000 Robux وسكنات نادرة', featured:true, bestseller:true, badge:'best', features:['Robux: 5000','سكنات نادرة: 15+','ألعاب مفضلة: 20+','تسليم فوري'] },
  { name:'حساب روبلوكس - 10000 Robux (بريميوم)', slug:'roblox-10000', price:110, oldPrice:150, cat:2, images:['https://images.unsplash.com/photo-1614294148960-9aa740632a87?w=800'], description:'حساب Roblox مع 10000 Robux وكل السكنات', featured:true, bestseller:true, badge:'sale', features:['Robux: 10000','جميع السكنات النادرة','ألعاب مفضلة: 30+','تسليم فوري'] },
  { name:'حساب فورتنايت - مستوى 100', slug:'fortnite-level-100', price:40, oldPrice:55, cat:3, images:['https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=800'], description:'حساب Fortnite مستوى 100 مع سكنات نادرة', featured:true, bestseller:false, badge:'sale', features:['المستوى: 100','سكنات نادرة: 20+','Battle Pass: مكتمل','تسليم فوري'] },
  { name:'حساب Call of Duty Mobile', slug:'cod-mobile', price:35, oldPrice:50, cat:3, images:['https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800'], description:'حساب COD Mobile مع أسلحة مطورة', featured:true, bestseller:false, badge:'sale', features:['المستوى: 150','أسلحة مطورة: 25+','Battle Pass: مكتمل','تسليم فوري'] },
  { name:'حساب Valorant - مستوى 50', slug:'valorant-level-50', price:50, oldPrice:70, cat:3, images:['https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800'], description:'حساب Valorant مستوى 50 مع سكنات نادرة', featured:true, bestseller:true, badge:'best', features:['المستوى: 50','سكنات أسلحة: 15+','عملاء: 8','Battle Pass: مكتمل','تسليم فوري'] }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ تم الاتصال بقاعدة البيانات');
    if(await User.exists({})||await Category.exists({})||await Product.exists({})||await Coupon.exists({})) throw new Error('Seed only works on an empty database. Use npm run admin:setup for an existing store.');
    const password=process.env.ADMIN_PASSWORD;
    if(!password||password.length<12||!process.env.ADMIN_EMAIL) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters)');
    await User.create({name:'Qorix Admin',email:process.env.ADMIN_EMAIL,password,role:'admin'});
    const cats = await Category.insertMany(categories);
    console.log(`✅ تم إضافة ${cats.length} تصنيفات`);

    const prods = products.map((p,i)=>({ name:p.name, slug:p.slug, price:p.price, oldPrice:p.oldPrice, description:p.description, images:p.images, featured:p.featured, bestseller:p.bestseller, badge:p.badge, features:p.features, stock:999, rating:5, reviews:0, sizes:[], colors:[], note:'تسليم الحساب خلال 24 ساعة', categoryId:cats[p.cat]._id }));
    await Product.insertMany(prods);
    console.log(`✅ تم إضافة ${prods.length} منتج`);

    console.log('\n🎉 تم تنفيذ الـ Seed بنجاح!');
    await mongoose.disconnect();
    process.exit(0);
  } catch (e) { console.error('❌ خطأ:', e.message); process.exit(1); }
}
seed();
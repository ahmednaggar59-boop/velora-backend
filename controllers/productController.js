const Product = require('../models/Product');
const Order=require('../models/Order');
const mongoose=require('mongoose');
const escapeRegex=v=>String(v).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

// 1️⃣ الحصول على كل المنتجات (مع الفلترة والبحث)
exports.getProducts = async (req, res, next) => {
  try {
    const { category, search, minPrice, maxPrice, sort, page = 1, limit = 20, featured, bestseller, badge } = req.query;

    let query = {};

    // فلترة حسب التصنيف
    if(category){if(!mongoose.isValidObjectId(category))return res.status(400).json({success:false,message:'تصنيف غير صالح'});query.categoryId=new mongoose.Types.ObjectId(category)}
    
    // البحث بالاسم أو الوصف
    if (search) {
      query.$or = [
        { name: { $regex: escapeRegex(String(search).slice(0,100)), $options: 'i' } },
        { description: { $regex: escapeRegex(String(search).slice(0,100)), $options: 'i' } }
      ];
    }
    
    // فلترة حسب السعر
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    
    // فلاتر إضافية
    if (featured === 'true') query.featured = true;
    if (bestseller === 'true') query.bestseller = true;
    if (badge) query.badge = badge;

    // ترتيب النتائج
    let sortOption = { createdAt: -1 };
    if (sort === 'price-low') sortOption = { price: 1 };
    else if (sort === 'price-high') sortOption = { price: -1 };
    else if (sort === 'popular') sortOption = { reviews: -1 };
    else if (sort === 'rating') sortOption = { rating: -1 };
    else if (sort === 'name') sortOption = { name: 1 };

    const pageNum=Math.max(1,Math.min(10000,parseInt(page)||1));
    const limitNum=Math.max(1,Math.min(100,parseInt(limit)||20));
    const skip = (pageNum - 1) * limitNum;

    // جلب المنتجات والعدد الإجمالي في نفس الوقت
    const coverOnly=req.query.coverOnly==='1';
    const queryProducts=coverOnly?Product.aggregate([
      {$match:query},{$sort:sortOption},{$skip:skip},{$limit:limitNum},
      {$project:{name:1,slug:1,description:1,price:1,oldPrice:1,categoryId:1,stock:1,rating:1,reviews:1,badge:1,featured:1,bestseller:1,isNew:1,createdAt:1,images:{$slice:[{$ifNull:['$images',[]]},1]},photoCount:{$size:{$ifNull:['$images',[]]}},coverOnly:{$literal:true}}}
    ]).then(rows=>Product.populate(rows,{path:'categoryId',select:'name slug'})):Product.find(query).populate('categoryId','name slug').sort(sortOption).skip(skip).limit(limitNum);
    const [products,total]=await Promise.all([queryProducts,Product.countDocuments(query)]);

    res.json({
      success: true,
      count: products.length,
      total,
      pages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      products
    });
  } catch (error) {
    next(error);
  }
};

// 2️⃣ الحصول على منتج واحد بالـ ID
exports.getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('categoryId', 'name slug');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// 3️⃣ الحصول على منتج بالـ Slug
exports.getProductBySlug = async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug })
      .populate('categoryId', 'name slug');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// 4️⃣ إضافة منتج جديد (أدمن فقط)
exports.createProduct = async (req, res, next) => {
  try {
    const { name, description, price, categoryId, images, stock } = req.body;

    // التحقق من الحقول المطلوبة
    if (!name || !description || price === undefined || !categoryId || !images || stock === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    if(!Number.isSafeInteger(stock)||stock<0)return res.status(400).json({success:false,message:'المخزون يجب أن يكون رقماً صحيحاً غير سالب'});
    const product = await Product.create(req.body);
    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// 5️⃣ تحديث منتج (أدمن فقط)
exports.updateProduct = async (req, res, next) => {
  try {
    const {expectedStock,...patch}=req.body;
    const allowed=['name','slug','description','price','oldPrice','categoryId','images','stock','featured','badge','bestseller','isNew','sizes','colors'];
    const data=Object.fromEntries(Object.entries(patch).filter(([key])=>allowed.includes(key)));
    const filter={_id:req.params.id};
    if('stock' in data){
      if(!Number.isSafeInteger(data.stock)||data.stock<0||!Number.isSafeInteger(expectedStock)||expectedStock<0)return res.status(400).json({success:false,message:'حدّث صفحة الأدمن قبل تعديل المخزون.'});
      filter.stock=expectedStock;
    }
    const product=await Product.findOneAndUpdate(filter,{$set:data},{new:true,runValidators:true});

    if (!product) {
      return res.status(409).json({success:false,message:'المخزون اتغير أو الحساب لم يعد موجوداً. حدّث الصفحة.'});
    }

    res.json({success:true,product});
  }catch(error){next(error)}
};

// 6️⃣ حذف منتج (أدمن فقط)
exports.deleteProduct = async (req, res, next) => {
  try {
    const product=await mongoose.connection.transaction(async session=>{
      const doc=await Product.findByIdAndDelete(req.params.id,{session});
      if(!doc)return null;
      const linked=await Order.exists({'items.productId':req.params.id,status:{$in:['pending','processing']}}).session(session);
      if(linked)throw Object.assign(Error('الحساب مرتبط بطلب نشط؛ لا تحذفه حتى تنتهي الطلبات.'),{status:409});
      return doc;
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};
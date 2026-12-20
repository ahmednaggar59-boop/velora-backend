const express=require('express'),mongoose=require('mongoose');
const {protect}=require('../middleware/auth'),{admin}=require('../middleware/admin');
const {Settings,Ticket,Review,Audit,Watch}=require('../models/StoreOps');
const Product=require('../models/Product'),Order=require('../models/Order');
const {quantities,expirePending}=require('../utils/orderInventory'),{priceCoupon}=require('../utils/couponPricing');
const router=express.Router(), adminOnly=[protect,admin];
const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
const id=v=>typeof v==='string'&&/^[a-f0-9]{24}$/i.test(v);
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).catch(next);
const error=(res,status,message)=>res.status(status).json({success:false,message});
router.get('/settings',wrap(async(req,res)=>{
 const s=await Settings.findById('main').lean();res.json({success:true,settings:{announcement:s?.announcement||'',maintenance:!!s?.maintenance,holdHours:s?.holdHours||0,currencyAED:s?.currencyAED||0,currencyJOD:s?.currencyJOD||0,currencySAR:s?.currencySAR||0,currencyEGP:s?.currencyEGP||0}});
}));
router.put('/settings',...adminOnly,wrap(async(req,res)=>{
 const {announcement,maintenance,holdHours,currencyAED,currencyEGP,currencyJOD,currencySAR}=req.body;
 if(typeof announcement!=='string'||announcement.length>250||typeof maintenance!=='boolean'||!Number.isInteger(holdHours)||holdHours<0||holdHours>168||![currencyAED,currencyEGP,...[currencyJOD,currencySAR].filter(v=>v!==undefined)].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=10000))return error(res,400,'راجع إعدادات المتجر.');
 const settings=await Settings.findByIdAndUpdate('main',{ $set:{announcement,maintenance,holdHours,currencyAED,currencyEGP,...(currencyJOD!==undefined?{currencyJOD}:{}),...(currencySAR!==undefined?{currencySAR}:{})}},{upsert:true,new:true,runValidators:true});res.json({success:true,settings});
}));
router.post('/quote',wrap(async(req,res)=>{
 const rows=quantities(req.body.items),products=await Product.find({_id:{$in:rows.map(r=>r.id)}}).select('price stock').lean(),map=new Map(products.map(p=>[String(p._id),p]));
 let cents=0;for(const r of rows){const p=map.get(r.id);if(!p||p.stock<r.qty||!Number.isFinite(p.price))return error(res,409,'الحساب غير متاح بالكمية المطلوبة.');cents+=Math.round(p.price*r.qty*100);}
 const subtotal=cents/100,{discount,code}=await priceCoupon(req.body.couponCode,subtotal);
 res.json({success:true,subtotal,discount,code,total:Math.round((subtotal-discount)*100)/100});
}));
router.post('/expire-holds',...adminOnly,wrap(async(req,res)=>res.json({success:true,expired:await expirePending()})));
router.get('/admin/order-record/:id',...adminOnly,wrap(async(req,res)=>{
 if(!id(req.params.id))return error(res,400,'رقم غير صالح');
 const order=await Order.findById(req.params.id).select('orderId +adminNote +refundRecorded accounting');if(!order)return error(res,404,'الطلب غير موجود.');res.json({success:true,record:{note:order.adminNote||'',refund:order.refundRecorded||0}});
}));
router.put('/admin/order-record/:id',...adminOnly,wrap(async(req,res)=>{
 const {note,refund}=req.body;
 if(!id(req.params.id)||typeof note!=='string'||note.length>1500||typeof refund!=='number'||!Number.isFinite(refund)||refund<0||Math.abs(refund*100-Math.round(refund*100))>0.01)return error(res,400,'راجع الملاحظة ومبلغ الاسترداد.');
 const order=await Order.findOneAndUpdate({_id:req.params.id,$or:[{'accounting.received':{$gte:refund}},...(refund===0?[{'accounting.received':{$exists:false}}]:[])]},{$set:{adminNote:note,refundRecorded:refund}},{new:true,runValidators:true}).select('orderId +adminNote +refundRecorded');if(!order)return error(res,409,'الاسترداد المسجّل لا يمكن أن يتجاوز المبلغ المحصّل المسجل.');res.json({success:true});
}));
router.get('/audit',...adminOnly,wrap(async(req,res)=>res.json({success:true,events:await Audit.find().sort({createdAt:-1}).limit(150).lean()})));
router.get('/tickets',protect,wrap(async(req,res)=>res.json({success:true,tickets:await Ticket.find({user:req.user._id}).sort({updatedAt:-1}).limit(100).lean()})));
router.post('/tickets',protect,wrap(async(req,res)=>{
 const subject=text(req.body.subject,160),message=text(req.body.message,2000),reference=text(req.body.reference,80);
 if(!subject||!message)return error(res,400,'اكتب العنوان والتفاصيل.');
 if(await Ticket.countDocuments({user:req.user._id,status:{$ne:'closed'}})>=10)return error(res,429,'لديك 10 تذاكر مفتوحة بالفعل.');
 const ticket=await Ticket.create({user:req.user._id,subject,reference,messages:[{by:'customer',text:message}]});res.status(201).json({success:true,ticket});
}));
router.post('/tickets/:id/reply',protect,wrap(async(req,res)=>{
 const message=text(req.body.message,2000);if(!id(req.params.id)||!message)return error(res,400,'رد غير صالح.');
 const ticket=await Ticket.findOneAndUpdate({_id:req.params.id,user:req.user._id,status:{$ne:'closed'},'messages.99':{$exists:false}},{$push:{messages:{by:'customer',text:message}},$set:{status:'open'}},{new:true});
 if(!ticket)return error(res,404,'التذكرة غير متاحة للرد.');res.json({success:true,ticket});
}));
router.get('/admin/tickets',...adminOnly,wrap(async(req,res)=>res.json({success:true,tickets:await Ticket.find().sort({updatedAt:-1}).limit(200).populate('user','name email').lean()})));
router.post('/admin/tickets/:id/reply',...adminOnly,wrap(async(req,res)=>{
 const message=text(req.body.message,2000);if(!id(req.params.id)||!message)return error(res,400,'رد غير صالح.');
 const ticket=await Ticket.findOneAndUpdate({_id:req.params.id,status:{$ne:'closed'},'messages.99':{$exists:false}},{$push:{messages:{by:'support',text:message}},$set:{status:'answered'}},{new:true});
 if(!ticket)return error(res,404,'التذكرة غير متاحة للرد.');res.json({success:true,ticket});
}));
router.put('/admin/tickets/:id/close',...adminOnly,wrap(async(req,res)=>{
 if(!id(req.params.id))return error(res,400,'رقم غير صالح.');
 const ticket=await Ticket.findByIdAndUpdate(req.params.id,{$set:{status:'closed'}},{new:true});if(!ticket)return error(res,404,'التذكرة غير موجودة.');res.json({success:true,ticket});
}));
// Public feed: return only approved review content, never order/user identifiers.
router.get('/reviews/latest',wrap(async(req,res)=>{
 const rows=await Review.find({visible:true}).select('product rating text createdAt -_id').sort({createdAt:-1,_id:-1}).limit(12).lean();
 const products=await Product.find({_id:{$in:rows.map(r=>r.product).filter(id)}}).select('name').lean();
 const names=new Map(products.map(p=>[String(p._id),p.name]));
 res.json({success:true,reviews:rows.map(r=>({product:r.product,productName:names.get(r.product)||'حساب ألعاب',rating:r.rating,text:r.text,createdAt:r.createdAt}))});
}));
router.get('/notifications',protect,wrap(async(req,res)=>{
 const uid=req.user._id;
 const Sell=mongoose.models.SellRequest;
 const [orders,sells,tickets,watches]=await Promise.all([
  Order.find({user:uid}).select('orderId status updatedAt createdAt -_id').sort({updatedAt:-1}).limit(30).lean(),
  Sell?Sell.find({user:uid,reference:{$exists:true}}).select('reference status updatedAt createdAt -_id').sort({updatedAt:-1}).limit(30).lean():[],
  Ticket.find({user:uid}).select('subject status updatedAt -messages').sort({updatedAt:-1}).limit(30).lean(),
  Watch.find({user:uid}).select('product -_id').limit(100).lean()
 ]);
 const products=await Product.find({_id:{$in:watches.map(w=>w.product).filter(id)},stock:{$gt:0}}).select('name updatedAt').lean();
 const stamp=v=>v?new Date(v).toISOString():'';
 const events=[
  ...orders.map(o=>({key:'purchase:'+o.orderId+':'+o.status+':'+stamp(o.updatedAt||o.createdAt),type:'purchase',reference:o.orderId,status:o.status,at:o.updatedAt||o.createdAt})),
  ...sells.map(o=>({key:'sell:'+o.reference+':'+o.status+':'+stamp(o.updatedAt||o.createdAt),type:'sell',reference:o.reference,status:o.status,at:o.updatedAt||o.createdAt})),
  ...tickets.map(t=>({key:'ticket:'+t._id+':'+t.status+':'+stamp(t.updatedAt),type:'ticket',subject:t.subject,status:t.status,at:t.updatedAt})),
  ...products.map(p=>({key:'watch:'+p._id+':'+stamp(p.updatedAt),type:'watch',product:String(p._id),subject:p.name,at:p.updatedAt}))
 ].sort((a,b)=>new Date(b.at||0)-new Date(a.at||0)).slice(0,60);
 res.set('Cache-Control','no-store').json({success:true,events});
}));
router.get('/reviews/:product',wrap(async(req,res)=>{
 if(!id(req.params.product))return error(res,400,'حساب غير صالح.');
 const reviews=await Review.find({product:req.params.product,visible:true}).select('rating text createdAt -_id').sort({createdAt:-1}).limit(50).lean();res.json({success:true,reviews});
}));
router.post('/reviews',protect,wrap(async(req,res)=>{
 const reference=text(req.body.reference,80),product=text(req.body.product,24),rating=req.body.rating,comment=text(req.body.text,500);
 if(!id(product)||!Number.isInteger(rating)||rating<1||rating>5||!reference)return error(res,400,'راجع بيانات التقييم.');
 const order=await Order.findOne({orderId:reference,user:req.user._id,status:'completed','items.productId':product}).select('_id');
 if(!order)return error(res,400,'التقييم متاح لمشترياتك المسلّمة فقط.');
 try{await Review.create({user:req.user._id,order:order._id,product,rating,text:comment});}catch(e){if(e.code===11000)return error(res,409,'لقد أرسلت تقييم هذا الحساب بالفعل.');throw e}res.status(201).json({success:true});
}));
router.get('/admin/reviews',...adminOnly,wrap(async(req,res)=>res.json({success:true,reviews:await Review.find().sort({createdAt:-1}).limit(150).lean()})));
router.put('/admin/reviews/:id',...adminOnly,wrap(async(req,res)=>{
 if(!id(req.params.id)||typeof req.body.visible!=='boolean')return error(res,400,'بيانات غير صالحة.');
 const review=await Review.findByIdAndUpdate(req.params.id,{$set:{visible:req.body.visible}},{new:true});if(!review)return error(res,404,'التقييم غير موجود.');res.json({success:true,review});
}));
router.get('/watches',protect,wrap(async(req,res)=>{
 const watches=await Watch.find({user:req.user._id}).limit(100).lean();
 const products=await Product.find({_id:{$in:watches.map(w=>w.product)}}).select('name stock').lean();
 res.json({success:true,watches:watches.map(w=>({product:w.product,name:products.find(p=>String(p._id)===w.product)?.name||'حساب غير متاح',available:products.some(p=>String(p._id)===w.product&&p.stock>0)}))});
}));
router.put('/watches/:product',protect,wrap(async(req,res)=>{
 const product=req.params.product;if(!id(product))return error(res,400,'حساب غير صالح.');
 if(req.body.enabled===false){await Watch.deleteOne({user:req.user._id,product});return res.json({success:true});}
 if(!await Product.exists({_id:product}))return error(res,404,'الحساب غير موجود.');
 if(await Watch.countDocuments({user:req.user._id})>=100)return error(res,429,'وصلت للحد الأقصى للمتابعة.');
 await Watch.updateOne({user:req.user._id,product},{$setOnInsert:{user:req.user._id,product}},{upsert:true});res.json({success:true});
}));
module.exports=router;

const mongoose=require('mongoose');
const Product=require('../models/Product');
const Order=require('../models/Order');
const {Settings}=require('../models/StoreOps');
const {priceCoupon}=require('./couponPricing');
const STATES=['pending','processing','completed','cancelled'];
const fail=(status,message)=>Object.assign(new Error(message),{status});
function quantities(items){
 const map=new Map();
 if(!Array.isArray(items)||!items.length||items.length>50)throw fail(400,'السلة فارغة أو غير صالحة');
 for(const row of items){
  const id=String(row.productId||row.id||''),qty=Number(row.quantity??row.qty??1);
  if(!/^[a-f0-9]{24}$/i.test(id)||!Number.isSafeInteger(qty)||qty<1||qty>999)throw fail(400,'منتج أو كمية غير صالحة');
  const key=id.toLowerCase();const total=(map.get(key)||0)+qty;
  if(total>999)throw fail(400,'كمية غير صالحة');
  map.set(key,total);
 }
 return [...map].map(([id,qty])=>({id,qty}));
}
async function inTransaction(work){
 const session=await mongoose.startSession();
 try{let result;await session.withTransaction(async()=>{result=await work(session)});return result}
 finally{await session.endSession()}
}
async function reserve(rows,session){
 const result=[];
 for(const {id,qty} of rows){
  const product=await Product.findOneAndUpdate({_id:id,stock:{$gte:qty}},{$inc:{stock:-qty}},{new:true,session});
  if(!product)throw fail(409,'الحساب غير متاح بالكمية المطلوبة. حدّث السلة.');
  if(!Number.isFinite(product.price)||product.price<0)throw fail(409,'السعر غير صالح. تواصل مع المتجر.');
  result.push({productId:id,name:product.name,price:product.price,qty,image:product.images?.[0]||''});
 }
 return result;
}
async function release(items,session){
 for(const {id,qty} of quantities(items)){
  const p=await Product.findByIdAndUpdate(id,{$inc:{stock:qty}},{session});
  if(!p)throw fail(409,'أحد الحسابات المحجوزة حُذف. راجع المخزون قبل إلغاء الطلب.');
 }
}
async function createReservedOrder({orderId,items,customer,user,notes,couponCode}){
 const rows=quantities(items);
 try{return await inTransaction(async session=>{
  const previous=await Order.findOne({orderId}).session(session);
  if(previous)return {order:previous,existing:true};
  // Historical active orders did not necessarily reserve stock. Require an operator review before accepting a competing sale.
  const old=await Order.exists({status:{$in:['pending','processing']},inventoryState:{$exists:false},'items.productId':{$in:rows.map(r=>r.id)}}).session(session);
  if(old)throw fail(409,'الحساب قيد مراجعة طلب سابق. تواصل مع المتجر للتأكد من التوفر.');
  const normalized=await reserve(rows,session);
  const subtotal=Math.round(normalized.reduce((sum,item)=>sum+item.price*item.qty,0)*100)/100;
  const {discount,code}=await priceCoupon(couponCode,subtotal,session,true);
  const total=Math.round((subtotal-discount)*100)/100;
  const settings=await Settings.findById('main').session(session);
  if(settings?.maintenance)throw fail(503,'المتجر في الصيانة حالياً. حاول لاحقاً.');
  const holdExpiresAt=settings?.holdHours>0?new Date(Date.now()+settings.holdHours*3600000):undefined;
  const [order]=await Order.create([{orderId,user,items:normalized,customer,notes,couponCode:code,subtotal,discount,status:'pending',type:'purchase',total,inventoryState:'reserved',holdExpiresAt}],{session});
  return {order,existing:false};
 })}
 catch(error){if(error.code===11000){const previous=await Order.findOne({orderId});if(previous)return {order:previous,existing:true}}throw error}
}
async function updatePurchaseStatus(id,next){
 if(!STATES.includes(next))throw fail(400,'حالة غير صالحة');
 if(!/^[a-f0-9]{24}$/i.test(String(id)))throw fail(400,'رقم الطلب غير صالح');
 return inTransaction(async session=>{
  const order=await Order.findById(id).session(session);
  if(!order)throw fail(404,'الطلب غير موجود');
  let state=order.inventoryState;
  // A historical delivery may already have been reconciled manually; never add/subtract it automatically.
  if(!state&&order.status==='completed'){if(next!=='completed')throw fail(409,'طلب قديم تم تسليمه قبل نظام المخزون؛ احتفظ بأرشفته وراجع المخزون يدوياً.');return order}
  if(next==='cancelled'){
   if(state==='reserved'){await release(order.items,session);state='released'}
   else if(!state)state='released';
   // Sold inventory is never returned automatically, even if the case is reopened.
  }else if(!state||state==='released'){
   await reserve(quantities(order.items),session);
   state='reserved';
  }
  if(next==='completed'&&state==='reserved')state='sold';
  order.status=next;order.inventoryState=state;
  order.holdExpiresAt=undefined; // Staff review/removal is manual; expiry only applies to untouched new pending orders.
  await order.save({session});return order;
 });
}
async function expirePending(now=new Date()){
 const rows=await Order.find({status:'pending',inventoryState:'reserved',holdExpiresAt:{$lte:now}}).select('_id').limit(50);
 let expired=0;for(const row of rows){try{const ok=await inTransaction(async session=>{
  const order=await Order.findOne({_id:row._id,status:'pending',inventoryState:'reserved',holdExpiresAt:{$lte:now}}).session(session);
  if(!order)return false;
  await release(order.items,session);order.status='cancelled';order.inventoryState='released';order.cancellationReason='انتهت مهلة الحجز قبل المراجعة';order.holdExpiresAt=undefined;await order.save({session});return true;
 });if(ok)expired++;}catch(e){console.error('Hold expiry failed',e.message)}}
 return expired;
}
module.exports={quantities,createReservedOrder,updatePurchaseStatus,fail,expirePending};

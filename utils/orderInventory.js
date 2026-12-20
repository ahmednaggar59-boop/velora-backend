const mongoose=require('mongoose');
const Product=require('../models/Product');
const Order=require('../models/Order');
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
  const total=Math.round(normalized.reduce((sum,item)=>sum+item.price*item.qty,0)*100)/100;
  const [order]=await Order.create([{orderId,user,items:normalized,customer,notes,couponCode,status:'pending',type:'purchase',total,inventoryState:'reserved'}],{session});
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
  await order.save({session});return order;
 });
}
module.exports={quantities,createReservedOrder,updatePurchaseStatus,fail};

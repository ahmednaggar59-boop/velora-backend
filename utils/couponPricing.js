const Coupon=require('../models/Coupon');
const fail=(status,message)=>Object.assign(Error(message),{status});
const cents=n=>Math.round(n*100);
function discountFor(coupon,subtotal,now=new Date()){
 if(!coupon||!coupon.isActive||(coupon.expiresAt&&coupon.expiresAt<=now)||(coupon.startsAt&&coupon.startsAt>now)||(coupon.usageLimit>0&&coupon.usedCount>=coupon.usageLimit))throw fail(400,'الكوبون غير صالح أو انتهت صلاحيته.');
 if(cents(coupon.minOrderAmount||0)>cents(subtotal))throw fail(400,'لم تصل قيمة الطلب للحد الأدنى للكوبون.');
 const v=Number(coupon.value??coupon.discount);
 if(!Number.isFinite(v)||v<=0||!['percentage','fixed'].includes(coupon.type)||coupon.type==='percentage'&&v>100)throw fail(400,'قيمة الكوبون غير صالحة.');
 return Math.min(cents(subtotal),coupon.type==='percentage'?Math.round(cents(subtotal)*v/100):cents(v))/100;
}
async function priceCoupon(code,subtotal,session,consume=false){
 if(!code)return {discount:0,code:null};
 if(typeof code!=='string'||!code.trim()||code.length>40)throw fail(400,'كود الخصم غير صالح.');
 const normalized=code.trim().toUpperCase();
 let q=Coupon.findOne({code:normalized});if(session)q=q.session(session);
 const coupon=await q;
 const discount=discountFor(coupon,subtotal);
 if(consume){
  const r=await Coupon.updateOne({_id:coupon._id,...(coupon.usedCount?{usedCount:coupon.usedCount}:{$or:[{usedCount:0},{usedCount:{$exists:false}}]})},{$inc:{usedCount:1}},{session});
  if(r.modifiedCount!==1)throw fail(409,'تغير الكوبون. أعد المحاولة.');
 }
 return {discount,code:normalized};
}
module.exports={discountFor,priceCoupon};

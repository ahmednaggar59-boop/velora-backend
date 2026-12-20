const express=require('express'),Coupon=require('../models/Coupon');
const {protect}=require('../middleware/auth'),{admin}=require('../middleware/admin');
const {priceCoupon}=require('../utils/couponPricing');
const router=express.Router(),guard=[protect,admin],wrap=f=>(req,res,next)=>Promise.resolve(f(req,res)).catch(next);
const invalid=(res)=>res.status(400).json({success:false,message:'راجع بيانات الكوبون وتواريخ العرض.'});
function fields(b){
 const code=typeof b.code==='string'?b.code.trim().toUpperCase():'';
 const {type,value}=b,minOrderAmount=Number(b.minOrderAmount??b.minOrder??0),usageLimit=Number(b.usageLimit??b.maxUses??0);
 const startsAt=b.startsAt?new Date(b.startsAt):null,expiresAt=b.expiresAt?new Date(b.expiresAt):null;
 if(!code||code.length>40||!['fixed','percentage'].includes(type)||!Number.isFinite(value)||value<=0||type==='percentage'&&value>100||!Number.isFinite(minOrderAmount)||minOrderAmount<0||!Number.isInteger(usageLimit)||usageLimit<0||startsAt&&isNaN(+startsAt)||expiresAt&&isNaN(+expiresAt)||startsAt&&expiresAt&&startsAt>=expiresAt)return null;
 return {code,type,value,minOrderAmount,usageLimit,startsAt,expiresAt,isActive:(b.isActive??b.active)!==false};
}
router.get('/',...guard,wrap(async(req,res)=>res.json({success:true,coupons:await Coupon.find().sort({createdAt:-1})})));
router.get('/:id',...guard,wrap(async(req,res)=>{const coupon=await Coupon.findById(req.params.id);if(!coupon)return res.status(404).json({success:false,message:'غير موجود'});res.json({success:true,coupon})}));
router.post('/',...guard,wrap(async(req,res)=>{const data=fields(req.body);if(!data)return invalid(res);const coupon=await Coupon.create(data);res.status(201).json({success:true,coupon})}));
router.put('/:id',...guard,wrap(async(req,res)=>{const data=fields(req.body);if(!data)return invalid(res);const coupon=await Coupon.findByIdAndUpdate(req.params.id,{$set:data},{new:true,runValidators:true});if(!coupon)return res.status(404).json({success:false,message:'غير موجود'});res.json({success:true,coupon})}));
router.delete('/:id',...guard,wrap(async(req,res)=>{await Coupon.findByIdAndUpdate(req.params.id,{$set:{isActive:false}});res.json({success:true})}));
router.post('/validate',wrap(async(req,res)=>{const {code,orderTotal}=req.body;if(typeof orderTotal!=='number'||!Number.isFinite(orderTotal)||orderTotal<0||!code)return invalid(res);const {discount}=await priceCoupon(code,orderTotal);res.json({success:true,discount})}));
module.exports=router;

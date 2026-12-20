const router=require('express').Router();
const Subscriber=require('../models/Subscriber');
const {protect}=require('../middleware/auth');
const {admin}=require('../middleware/admin');
const {sendEmail}=require('../utils/email');
router.get('/',protect,admin,async(req,res,next)=>{
 try{res.json({success:true,subscribers:await Subscriber.find().sort({createdAt:-1})});}catch(e){next(e)}
});
router.post('/subscribe',async(req,res,next)=>{
 try{
  const email=String(req.body.email||'').trim().toLowerCase();
  if(!/^\S+@\S+\.\S+$/.test(email))return res.status(400).json({success:false,message:'Invalid email'});
  const result=await Subscriber.updateOne({email},{$setOnInsert:{email}},{upsert:true});
  if(result.upsertedCount)sendEmail({to:email,subject:'Welcome to QORIX',html:'<p>Thank you for subscribing to QORIX.</p>'}).catch(()=>{});
  res.json({success:true,message:'Subscribed successfully'});
 }catch(e){next(e)}
});
module.exports=router;

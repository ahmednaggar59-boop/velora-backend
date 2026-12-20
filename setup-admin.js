require('dotenv').config();
const mongoose=require('mongoose');
const User=require('./models/User');
(async()=>{
 const {MONGODB_URI,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env;
 if(!MONGODB_URI||!ADMIN_EMAIL||!ADMIN_PASSWORD||ADMIN_PASSWORD.length<12)throw new Error('Set MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD (12+ characters).');
 await mongoose.connect(MONGODB_URI);
 let user=await User.findOne({email:ADMIN_EMAIL.trim().toLowerCase()});
 if(!user)user=new User({name:'Qorix Admin',email:ADMIN_EMAIL});
 user.password=ADMIN_PASSWORD;user.role='admin';user.isActive=true;await user.save();
 console.log('Admin account configured.');
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>mongoose.disconnect());

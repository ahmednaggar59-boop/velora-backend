const assert=require('node:assert/strict');
const express=require('express');
const jwt=require('jsonwebtoken');
const User=require('../models/User');
const Order=require('../models/Order');
const Product=require('../models/Product');
const mongoose=require('mongoose');
process.env.JWT_SECRET='test-only-secret-not-for-production';
const id='64a000000000000000000001', regular='64a000000000000000000002';
const admin={_id:id,role:'admin',name:'Test Admin',isActive:true};
const customer={_id:regular,role:'user',name:'Test User',isActive:true};
const chain=result=>({select(){return this},sort(){return this},then(resolve,reject){return Promise.resolve(result).then(resolve,reject)}});
User.findById=x=>chain(x===id?admin:x===regular?customer:null);
User.findOne=()=>chain({...admin,comparePassword:async p=>p==='test-password'});
User.find=()=>chain([customer]);
Order.find=()=>chain([{orderId:'TEST',status:'pending'}]);
(async()=>{
 const app=express();app.use(express.json());
 for(const name of ['auth','admin','users','orders','contact','coupons','newsletter','products','categories'])app.use('/api/'+name,require('../routes/'+name));
 const server=app.listen(0,'127.0.0.1');
 try{
  await new Promise(resolve=>server.once('listening',resolve));
  const base='http://127.0.0.1:'+server.address().port+'/api';
  async function request(path,token,method='GET',body){
   const r=await fetch(base+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};
  }
  const login=await request('/auth/login',null,'POST',{email:'test@example.com',password:'test-password'});
  assert.equal(login.status,200);assert.ok(login.data.token);assert.equal(login.data.user.role,'admin');
  const token=login.data.token, userToken=jwt.sign({id:regular},process.env.JWT_SECRET);
  assert.equal((await request('/admin/me',token)).status,200);
  for(const path of ['/admin/orders','/admin/users','/users','/orders/admin/orders','/contact/messages','/contact/sell','/coupons','/newsletter']){
   assert.equal((await request(path)).status,401,path);
   assert.equal((await request(path,userToken)).status,403,path);
   assert.equal((await request(path,'fake-session')).status,401,path);
  }
  assert.equal((await request('/admin/orders',token)).data.orders[0].orderId,'TEST');
  assert.equal((await request('/admin/users',token)).data.users[0].role,'user');
  assert.equal((await request('/contact/sell/'+id+'/status',token,'PUT',{status:'invalid'})).status,400);
  const coupon=new (require('../models/Coupon'))({code:'TEST',type:'fixed',value:20});
  assert.equal(coupon.validateSync(),undefined);
  const order=new Order({orderId:'TEST',customer:{name:'test',phone:'test'},total:10,items:[{productId:id,name:'test',price:10,qty:1}],status:'completed'});
  assert.equal(order.validateSync(),undefined);
  console.log('PASS: login, admin session, protected routes, role restrictions, order listing, coupon/order model validation.');
 }finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

const assert=require('node:assert/strict');
const express=require('express');
const jwt=require('jsonwebtoken');
const mongoose=require('mongoose');
const User=require('../models/User');
const Product=require('../models/Product');
const Order=require('../models/Order');
process.env.JWT_SECRET='local-test-secret';
const uid='64a000000000000000000001', aid='64a000000000000000000002', pid='64a000000000000000000003';
const users={[uid]:{_id:uid,role:'user',isActive:true,name:'Test'},[aid]:{_id:aid,role:'admin',isActive:true}};
const chain=v=>({select(){return this},sort(){return this},then(a,b){return Promise.resolve(v).then(a,b)}});
User.findById=id=>chain(users[id]);
Product.findById=async()=>({name:'Test',price:20,stock:9,images:[]});
let orders=[], sales=[];
Order.findOne=q=>chain(orders.find(o=>o.orderId===q.orderId));
Order.find=q=>chain(orders.filter(o=>o.user===q.user));
Order.create=async o=>{const x={...o,_id:pid,createdAt:new Date()};orders.push(x);return x};
Order.findByIdAndUpdate=async(id,patch)=>Object.assign(orders.find(o=>o._id===id),patch);
const mail=require('../utils/email');mail.sendEmail=()=>new Promise(()=>{}); // SMTP never responds
const app=express();app.use(express.json());
app.use('/orders',require('../routes/orders'));
app.use('/contact',require('../routes/contact'));
app.use('/auth',require('../routes/auth'));
const Sell=mongoose.model('SellRequest');
Sell.create=async o=>{const x={...o,_id:pid,status:'pending',createdAt:new Date()};sales.push(x);return x};
Sell.findOne=q=>chain(sales.find(o=>o.reference===q.reference));
Sell.find=q=>chain(sales.filter(o=>o.user===q.user));
Sell.findByIdAndUpdate=async(id,patch)=>Object.assign(sales.find(o=>o._id===id),patch);
const customer=jwt.sign({id:uid},process.env.JWT_SECRET),admin=jwt.sign({id:aid},process.env.JWT_SECRET);
(async()=>{
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const base='http://127.0.0.1:'+server.address().port;
 async function req(path,token,method='GET',body){const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(3000)});return {code:r.status,data:await r.json()}}
 try{
  const body={attemptId:'12345678-1234-1234-1234-123456789abc',items:[{id:pid,qty:2}],customer:{name:'Test',phone:'000',email:'test@example.invalid'},total:1};
  const purchase=await req('/orders',customer,'POST',body);
  assert.equal(purchase.code,201);assert.equal(purchase.data.order.total,40);
  assert.equal((await req('/orders',customer,'POST',body)).data.orderId,purchase.data.orderId);assert.equal(orders.length,1);
  assert.equal((await req('/orders/my',customer)).data.orders.length,1);
  assert.equal((await req('/orders/admin/orders/'+pid+'/status',admin,'PUT',{status:'processing'})).code,200);
  assert.equal((await req('/orders/track/'+purchase.data.orderId)).data.order.status,'processing');
  assert.equal((await req('/orders', 'fake','POST',body)).code,401);
  const sb={attemptId:'12345678-1234-1234-1234-123456789abc',game:'Test',level:'1',description:'Test',price:20,sellerName:'Test',sellerPhone:'000',sellerEmail:'test@example.invalid'};
  const sale=await req('/contact/sell',customer,'POST',sb);
  assert.equal(sale.code,201);assert.ok(sale.data.requestId);
  assert.equal((await req('/contact/sell',customer,'POST',sb)).data.requestId,sale.data.requestId);assert.equal(sales.length,1);
  assert.equal((await req('/contact/sell/my',customer)).data.requests.length,1);
  assert.equal((await req('/contact/sell/my')).code,401);
  assert.equal((await req('/contact/sell/'+pid+'/status',customer,'PUT',{status:'approved'})).code,403);
  assert.equal((await req('/contact/sell/'+pid+'/status',admin,'PUT',{status:'approved'})).code,200);
  assert.equal((await req('/contact/sell/track/'+sale.data.requestId)).data.request.status,'approved');
  assert.equal((await req('/contact/sell/track/SELL-123')).code,404);
  assert.equal((await req('/auth/profile',customer)).code,200);
  console.log('PASS: checkout despite stalled email, retry deduplication, purchase and sale status synchronization, customer session and permissions.');
 } finally {server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

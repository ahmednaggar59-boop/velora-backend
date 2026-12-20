const mongoose=require('mongoose');
const {Schema}=mongoose;
const model=(name,schema)=>mongoose.models[name]||mongoose.model(name,schema);
const Settings=model('StoreSettings',new Schema({
 _id:{type:String,default:'main'},announcement:{type:String,default:'',maxlength:250},
 maintenance:{type:Boolean,default:false},holdHours:{type:Number,default:0,min:0,max:168},
 currencyAED:{type:Number,default:0,min:0},currencyJOD:{type:Number,default:0,min:0},currencySAR:{type:Number,default:0,min:0},currencyEGP:{type:Number,default:0,min:0}
},{timestamps:true}));
const Ticket=model('SupportTicket',new Schema({
 user:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true},
 subject:{type:String,required:true,maxlength:160},reference:{type:String,maxlength:80},
 status:{type:String,enum:['open','answered','closed'],default:'open'},
 messages:[{by:{type:String,enum:['customer','support']},text:{type:String,maxlength:2000},at:{type:Date,default:Date.now}}]
},{timestamps:true}));
const reviewSchema=new Schema({
 user:{type:Schema.Types.ObjectId,required:true},order:{type:Schema.Types.ObjectId,required:true},
 product:{type:String,required:true,index:true},rating:{type:Number,min:1,max:5,required:true},
 text:{type:String,maxlength:500},visible:{type:Boolean,default:false}
},{timestamps:true});
reviewSchema.index({user:1,order:1,product:1},{unique:true});
const Review=model('VerifiedReview',reviewSchema);
const Audit=model('AdminAudit',new Schema({
 actor:{type:Schema.Types.ObjectId,required:true},method:String,path:String,status:Number,
 createdAt:{type:Date,default:Date.now,index:true}
}));
const watchSchema=new Schema({
 user:{type:Schema.Types.ObjectId,required:true,index:true},product:{type:String,required:true}
},{timestamps:true});
watchSchema.index({user:1,product:1},{unique:true});
const Watch=model('StockWatch',watchSchema);
module.exports={Settings,Ticket,Review,Audit,Watch};

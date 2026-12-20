const nodemailer=require('nodemailer');
exports.sendEmail=async({to,subject,html})=>{
 const {EMAIL_HOST,EMAIL_PORT,EMAIL_USER,EMAIL_PASS,EMAIL_FROM}=process.env;
 if(!EMAIL_USER||!EMAIL_PASS) throw new Error('Email service is not configured');
 const port=Number(EMAIL_PORT||587);
 const transport=nodemailer.createTransport({host:EMAIL_HOST||'smtp.gmail.com',port,secure:port===465,connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000,auth:{user:EMAIL_USER,pass:EMAIL_PASS}});
 return transport.sendMail({from:EMAIL_FROM||EMAIL_USER,to,subject,html});
};

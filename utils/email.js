const nodemailer = require('nodemailer');

// إنشاء transporter (وسيلة إرسال الإيميل)
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: false, // true للـ 465 port, false للـ 587
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// دالة إرسال الإيميل
const sendEmail = async (options) => {
  try {
    const mailOptions = {
      from: `"VELORA Store" <${process.env.EMAIL_FROM}>`,
      to: options.to,
      subject: options.subject,
      html: options.html
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error('❌ Email error:', error.message);
    throw error;
  }
};

// قالب إيميل ترحيبي
const welcomeEmail = (name, email) => {
  return {
    to: email,
    subject: 'Welcome to VELORA! 🎉',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #c9a961;">Welcome to VELORA, ${name}!</h2>
        <p>Thank you for joining our beauty family. We're excited to have you!</p>
        <p>Use code <strong style="color: #c9a961;">BEAUTY15</strong> for 15% off your first order.</p>
        <a href="http://localhost:5500" style="display:inline-block;padding:12px 24px;background:#c9a961;color:white;text-decoration:none;border-radius:4px;margin-top:20px;">Start Shopping</a>
        <hr style="margin:30px 0;border:none;border-top:1px solid #eee;">
        <p style="color:#888;font-size:12px;">VELORA - Luxury Beauty Store</p>
      </div>
    `
  };
};

// قالب إيميل تأكيد الطلب
const orderConfirmationEmail = (name, orderId, total, items) => {
  const itemsList = items.map(item => 
    `<li>${item.name} x${item.quantity} - ${item.price * item.quantity} EGP</li>`
  ).join('');

  return {
    to: name,
    subject: `Order Confirmation - ${orderId} 📦`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #c9a961;">Thank you for your order!</h2>
        <p><strong>Order ID:</strong> ${orderId}</p>
        <p><strong>Total:</strong> ${total} EGP</p>
        <h3>Items:</h3>
        <ul>${itemsList}</ul>
        <p>We'll contact you soon to confirm delivery.</p>
        <hr style="margin:30px 0;border:none;border-top:1px solid #eee;">
        <p style="color:#888;font-size:12px;">VELORA - Luxury Beauty Store</p>
      </div>
    `
  };
};

// قالب إيميل تحديث حالة الطلب
const orderStatusEmail = (email, name, orderId, status) => {
  const statusMap = {
    pending: 'قيد المراجعة',
    processing: 'قيد التجهيز',
    shipped: 'تم الشحن',
    delivered: 'تم التسليم',
    cancelled: 'ملغي'
  };

  return {
    to: email,
    subject: `Order ${orderId} - Status Update 🚚`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #c9a961;">Order Status Update</h2>
        <p>Dear ${name},</p>
        <p>Your order <strong>${orderId}</strong> status has been updated to: <strong style="color: #c9a961;">${statusMap[status] || status}</strong></p>
        <hr style="margin:30px 0;border:none;border-top:1px solid #eee;">
        <p style="color:#888;font-size:12px;">VELORA - Luxury Beauty Store</p>
      </div>
    `
  };
};

module.exports = { 
  sendEmail, 
  welcomeEmail, 
  orderConfirmationEmail, 
  orderStatusEmail 
};
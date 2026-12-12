const { sendEmail } = require('../utils/email');

// 1️⃣ الاشتراك في النشرة البريدية
exports.subscribe = async (req, res, next) => {
  try {
    const { email } = req.body;

    // التحقق من الإيميل
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // التحقق من صحة الإيميل
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email'
      });
    }

    // إرسال إيميل ترحيبي
    await sendEmail({
      to: email,
      subject: 'Welcome to VELORA Newsletter 🎉',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #c9a961;">Welcome to VELORA!</h2>
          <p>Thank you for subscribing to our newsletter.</p>
          <p>You'll receive exclusive offers and updates directly to your inbox.</p>
          <p>Use code <strong style="color: #c9a961; font-size: 18px;">BEAUTY15</strong> for 15% off your first order!</p>
          <a href="http://localhost:5500" style="display:inline-block;padding:12px 24px;background:#c9a961;color:white;text-decoration:none;border-radius:4px;margin-top:20px;">Start Shopping</a>
          <hr style="margin:30px 0;border:none;border-top:1px solid #eee;">
          <p style="color:#888;font-size:12px;">VELORA - Luxury Beauty Store</p>
        </div>
      `
    });

    res.json({
      success: true,
      message: 'Subscribed successfully'
    });
  } catch (error) {
    next(error);
  }
};
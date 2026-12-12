const { sendEmail } = require('../utils/email');

// 1️⃣ إرسال رسالة من نموذج التواصل
exports.submitContact = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;

    // التحقق من الحقول المطلوبة
    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    // إرسال إيميل للإدارة
    await sendEmail({
      to: process.env.EMAIL_FROM,
      subject: `Contact Form: ${subject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #c9a961;">New Contact Form Submission</h2>
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Subject:</strong> ${subject}</p>
          <p><strong>Message:</strong></p>
          <p style="background:#f5f5f5;padding:15px;border-radius:4px;">${message}</p>
        </div>
      `
    });

    // إرسال إيميل تأكيد للمستخدم
    await sendEmail({
      to: email,
      subject: 'Thank you for contacting VELORA',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #c9a961;">Thank you for reaching out!</h2>
          <p>Dear ${name},</p>
          <p>We have received your message and will get back to you within 24 hours.</p>
          <p>Best regards,<br><strong>VELORA Team</strong></p>
        </div>
      `
    });

    res.json({
      success: true,
      message: 'Message sent successfully'
    });
  } catch (error) {
    next(error);
  }
};
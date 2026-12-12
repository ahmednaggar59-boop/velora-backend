const User = require('../models/User');
const Order = require('../models/Order');

// 1️⃣ عرض كل العملاء (أدمن فقط)
exports.getAllUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find({ role: 'customer' })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments({ role: 'customer' })
    ]);

    res.json({
      success: true,
      users,
      total,
      pages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    next(error);
  }
};

// 2️⃣ عرض بيانات عميل واحد (أدمن فقط)
exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const orders = await Order.find({ userId: user._id });

    res.json({
      success: true,
      user,
      ordersCount: orders.length,
      totalSpent: orders.reduce((sum, o) => sum + o.total, 0)
    });
  } catch (error) {
    next(error);
  }
};

// 3️⃣ تحديث بيانات عميل (أدمن فقط)
exports.updateUser = async (req, res, next) => {
  try {
    const { name, email, phone, address, city, isActive } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, phone, address, city, isActive },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// 4️⃣ حذف عميل (أدمن فقط)
exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};
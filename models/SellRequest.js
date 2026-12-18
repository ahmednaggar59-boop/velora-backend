const mongoose = require('mongoose');

const sellRequestSchema = new mongoose.Schema({
  game: { type: String, required: true },
  level: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  sellerName: { type: String, required: true },
  sellerPhone: { type: String, required: true },
  sellerEmail: { type: String, required: true },
  images: [{ type: String }],
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'sold'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('SellRequest', sellRequestSchema);
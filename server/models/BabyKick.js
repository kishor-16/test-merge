const mongoose = require('mongoose');

const BabyKickSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    kickCount: { type: Number, default: 0 },
    lastUpdated: { type: Date, default: Date.now }
});

// Ensure one entry per user per day
BabyKickSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('BabyKick', BabyKickSchema);

const mongoose = require('mongoose');

const SymptomLogSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    symptom: { type: String, required: true },
    severity: { type: String, enum: ['None', 'Mild', 'Moderate', 'Severe'], default: 'None' },
    timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('SymptomLog', SymptomLogSchema);

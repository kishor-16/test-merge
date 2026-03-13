const mongoose = require('mongoose');

const RiskAssessmentSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    age: { type: Number, required: true },
    pregnancyWeek: { type: Number, required: true },
    weight: { type: Number, required: true },
    height: { type: Number },
    isFirstPregnancy: { type: Boolean, required: true },
    multiplePregnancy: { type: Boolean, required: true },
    systolicBP: { type: Number, required: true },
    diastolicBP: { type: Number, required: true },
    bloodSugar: { type: Number, required: true },
    hemoglobin: { type: Number, required: true },
    weightGain: { type: Number },
    symptoms: [{ type: String }],
    riskScore: { type: Number, required: true },
    riskLevel: { type: String, required: true }, // LOW, MODERATE, HIGH
    detectedRisks: [{ type: String }],
    recommendations: [{ type: String }],
    timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('RiskAssessment', RiskAssessmentSchema);

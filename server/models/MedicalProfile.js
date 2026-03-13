const mongoose = require('mongoose');

const MedicalProfileSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    bp: { type: String, required: true },
    sugarLevel: { type: String, required: true },
    medicines: [{ type: String }],
    exercises: { type: String },
    nextAppointmentDate: { type: String, required: true }, // Store as YYYY-MM-DD for easy comparison
    doctorNotes: { type: String },
    lastUpdated: { type: Date, default: Date.now }
});

module.exports = mongoose.model('MedicalProfile', MedicalProfileSchema);

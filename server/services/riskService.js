/**
 * Risk Assessment Service
 * Based on WHO, CDC, and NHS pregnancy guidelines.
 */

const calculateRisk = (data) => {
    const {
        systolicBP,
        diastolicBP,
        bloodSugar,
        hemoglobin,
        age,
        symptoms = [],
        pregnancyWeek
    } = data;

    let score = 0;
    const detectedRisks = [];
    const recommendations = [
        "Drink enough water",
        "Take prescribed prenatal supplements"
    ];

    // --- Blood Pressure Logic ---
    const isBPVisible = systolicBP >= 140 || diastolicBP >= 90;
    const isSevereBP = systolicBP >= 160 || diastolicBP >= 110;

    if (isBPVisible) {
        score += 3;
        detectedRisks.push("High Blood Pressure Risk");
    }
    if (isSevereBP) {
        detectedRisks.push("Severe Hypertension");
    }

    // --- Preeclampsia Logic ---
    const preeclampsiaSymptoms = ["swelling", "severe headache", "blurred vision"].filter(s =>
        symptoms.includes(s)
    );
    if (isBPVisible && preeclampsiaSymptoms.length > 0) {
        detectedRisks.push("Preeclampsia Risk");
        if (!recommendations.includes("Monitor blood pressure daily")) {
            recommendations.push("Monitor blood pressure daily");
        }
    }

    // --- Anemia Logic ---
    let anemiaThreshold = 11;
    if (pregnancyWeek >= 13 && pregnancyWeek <= 26) {
        anemiaThreshold = 10.5; // 2nd trimester threshold
    }

    if (hemoglobin < anemiaThreshold) {
        score += 2;
        detectedRisks.push("Anemia Risk");
        recommendations.push("Increase iron-rich foods (spinach, lentils, dates)");
    }

    // --- Gestational Diabetes Logic ---
    // FASTING GLUCOSE: If fasting glucose ≥ 5.1 mmol/L (92 mg/dL)
    // Assuming input is in mmol/L or user specified. For now, following user's 5.1 threshold.
    if (bloodSugar >= 5.1) {
        score += 2;
        detectedRisks.push("Gestational Diabetes Risk");
    }

    // --- Age Logic ---
    if (age > 35) {
        score += 1;
    }

    // --- Symptom Specific Scores ---
    if (symptoms.includes("swelling")) score += 1;
    if (symptoms.includes("severe headache")) score += 1;
    if (symptoms.includes("blurred vision")) score += 1;

    // --- Emergency Risk Logic ---
    const emergencySymptoms = [
        "vaginal bleeding",
        "severe abdominal pain",
        "reduced baby movement",
        "chest pain",
        "severe dizziness"
    ];
    const hasEmergency = symptoms.some(s => emergencySymptoms.includes(s));
    if (hasEmergency) {
        detectedRisks.push("Emergency Risk");
        recommendations.unshift("Consult a doctor immediately");
    }

    // --- Final Classification ---
    let riskLevel = "LOW";
    if (score >= 6 || hasEmergency || isSevereBP) {
        riskLevel = "HIGH";
        if (!recommendations.includes("Consult a doctor immediately")) {
            recommendations.unshift("Consult a doctor immediately");
        }
    } else if (score >= 3) {
        riskLevel = "MODERATE";
    }

    return {
        riskScore: score,
        riskLevel,
        detectedRisks,
        recommendations
    };
};

module.exports = {
    calculateRisk
};

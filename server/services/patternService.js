const SymptomLog = require('../models/SymptomLog');
const BabyKick = require('../models/BabyKick');

/**
 * Pattern Detection Service
 * Analyzes health data for trends and correlations.
 */

const detectPatterns = async (userId) => {
    const insights = [];
    const today = new Date().toISOString().split('T')[0];

    // 1. Detect consecutive symptoms (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const logs = await SymptomLog.find({
        userId,
        timestamp: { $gte: sevenDaysAgo }
    }).sort({ timestamp: 1 });

    const symptomHistory = {}; // { symptom: [dates] }
    logs.forEach(log => {
        if (!symptomHistory[log.symptom]) symptomHistory[log.symptom] = [];
        if (!symptomHistory[log.symptom].includes(log.date)) {
            symptomHistory[log.symptom].push(log.date);
        }
    });

    for (const [symptom, dates] of Object.entries(symptomHistory)) {
        if (dates.length >= 3) {
            // Check for 3 consecutive days
            let consecutive = 1;
            for (let i = 1; i < dates.length; i++) {
                const d1 = new Date(dates[i - 1]);
                const d2 = new Date(dates[i]);
                const diff = (d2 - d1) / (1000 * 60 * 60 * 24);
                if (diff === 1) {
                    consecutive++;
                } else {
                    consecutive = 1;
                }

                if (consecutive >= 3) {
                    insights.push({
                        type: 'PATTERN',
                        symptom,
                        message: `Pattern detected: Persistent ${symptom} for ${consecutive} days in a row.`,
                        recommendation: getSymptomRecommendation(symptom)
                    });
                    break;
                }
            }
        }
    }

    // 2. Specific Cluster Detection (Recent)
    const recentSymptoms = logs.filter(l => l.date === today).map(l => l.symptom);
    if (recentSymptoms.includes('swelling') && recentSymptoms.includes('severe headache') && recentSymptoms.includes('blurred vision')) {
        insights.push({
            type: 'CLUSTER',
            message: "Swelling + Headache + Blurred Vision detected. Possible Preeclampsia warning.",
            recommendation: "Consult a healthcare professional immediately."
        });
    }

    // 3. Low Kicks + repeated symptoms logic
    const kickEntry = await BabyKick.findOne({ userId, date: today });
    if (kickEntry && kickEntry.kickCount < 10) {
        const hasPersistentSymptoms = insights.some(i => i.type === 'PATTERN');
        if (hasPersistentSymptoms || recentSymptoms.length > 2) {
            insights.push({
                type: 'EMERGENCY_ESCALATION',
                message: "Low baby kicks detected alongside repeated symptoms. This indicates a high risk.",
                recommendation: "Please visit the nearest hospital emergency department immediately."
            });
        }
    }

    return insights;
};

const getSymptomRecommendation = (symptom) => {
    switch (symptom.toLowerCase()) {
        case 'severe headache':
            return "This may indicate high blood pressure. Please check your BP.";
        case 'swelling':
            return "This may indicate fluid retention or blood pressure changes.";
        case 'dizziness':
            return "Persistent dizziness could indicate anemia or abnormal sugar levels.";
        case 'severe abdominal pain':
            return "Severe pain requires immediate medical evaluation.";
        default:
            return "Monitor symptoms and consult a healthcare professional if they persist.";
    }
};

module.exports = {
    detectPatterns
};

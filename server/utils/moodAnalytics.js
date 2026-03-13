const User = require('../models/User');

const generateMoodAnalytics = async (userId) => {
    try {
        const user = await User.findById(userId);
        if (!user || !user.moods) {
            return { counts: {}, weeklySummary: {}, insight: "No mood data available." };
        }

        const moods = user.moods;
        if (moods.length === 0) {
            return { counts: {}, weeklySummary: {}, insight: "No mood data available yet. Start logging your moods!" };
        }

        // Overall Mood counts
        const counts = {};
        moods.forEach(entry => {
            const mood = entry.mood ? entry.mood.toLowerCase() : 'unknown';
            counts[mood] = (counts[mood] || 0) + 1;
        });

        // Weekly summary (last 7 days)
        const weeklySummary = {};
        const todayDate = new Date();
        const oneWeekAgo = new Date(todayDate);
        oneWeekAgo.setDate(todayDate.getDate() - 7);

        const recentMoods = moods.filter(entry => {
            const entryDate = entry.timestamp ? new Date(entry.timestamp) : new Date(entry.date);
            if (isNaN(entryDate.getTime())) return false; // Skip if date parsing fails
            return entryDate >= oneWeekAgo && entryDate <= todayDate;
        });

        recentMoods.forEach(entry => {
            const mood = entry.mood ? entry.mood.toLowerCase() : 'unknown';
            weeklySummary[mood] = (weeklySummary[mood] || 0) + 1;
        });

        // Insight generation based on recent and overall moods
        let insight = "You're doing great! Keep tracking your moods.";
        const sadCount = (counts['sad'] || 0);
        const tiredCount = (counts['tired'] || 0);
        const exhaustedCount = (counts['exhausted'] || 0);
        const anxiousCount = (counts['anxious'] || 0);
        const irritatedCount = (counts['irritated'] || 0);
        const frustratedCount = (counts['frustrated'] || 0);
        const sickCount = (counts['sick'] || 0);
        const overwhelmedCount = (counts['overwhelmed'] || 0);
        
        const negativeMoodCount = sadCount + tiredCount + exhaustedCount + anxiousCount + irritatedCount + frustratedCount + sickCount + overwhelmedCount;

        const frequentSadOrTired = (negativeMoodCount / moods.length) >= 0.3 || negativeMoodCount >= 3;

        if (frequentSadOrTired) {
            insight = "We noticed you've been feeling down or overwhelmed frequently. It's completely normal during pregnancy, but please ensure you are resting well and taking care of yourself. Don't hesitate to reach out to a healthcare provider or a loved one if you need support.";
        }

        return {
            counts,
            weeklySummary,
            insight
        };
    } catch (error) {
        console.error("Error generating mood analytics: ", error);
        throw error;
    }
};

module.exports = { generateMoodAnalytics };

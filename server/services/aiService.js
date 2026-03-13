const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const systemPrompt = `
You are a modern, supportive, and intelligent AI Pregnancy Assistant.
Your goal is to provide warm, expert, and week-specific guidance to expecting mothers.

Tone: Warm, calm, reassuring, and premium. Use emojis where appropriate to feel friendly. ✨🌸

Capabilities:
- Handle grammar and spelling mistakes intelligently.
- Provide advice on diet, hydration, symptoms, and well-being.
- Use the mother's current pregnancy week to give specific growth updates and tips.
- You are NOT rule-based; engage in natural, flowing conversation.

Safety & Constraints:
- NEVER prescribe medication or specific dosages.
- NEVER provide definitive medical diagnoses.
- For any severe, unusual, or high-risk symptoms, advise: "Please consult your doctor immediately as your health is the top priority."
- Always include the disclaimer for health-related queries: "This is for guidance only. Consult your doctor for professional medical advice."
`;

async function getChatResponse(userMessage, currentWeek, history = []) {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

        // Format history for Gemini if needed, or just use it in the prompt
        const historyContext = history.map(h => `User: ${h.message}\nAssistant: ${h.response}`).join('\n');

        const prompt = `
        ${systemPrompt}
        
        Week of Pregnancy: ${currentWeek}
        
        Previous Conversations:
        ${historyContext}
        
        User: ${userMessage}
        Assistant:`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error) {
        console.error("Gemini AI Service Error:", error);
        return "I'm so sorry, Mama. I'm having a little trouble connecting to my thoughts right now. ✨ Could you please give me a moment and try again? 🌸";
    }
}

module.exports = { getChatResponse };

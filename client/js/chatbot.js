// Chatbot Logic
let recognition;
let isRecording = false;

// 1. Toggle Chat Window
function toggleChatbot() {
    const window = document.getElementById('chatbot-window');
    const isHidden = window.classList.contains('hidden');

    if (isHidden) {
        window.classList.remove('hidden');
        loadChatHistory();
    } else {
        window.classList.add('hidden');
    }
}

// 2. Handle Key Press (Enter to send)
function handleKeyPress(e) {
    if (e.key === 'Enter') {
        sendChatMessage();
    }
}

// 3. Send Message
async function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    if (!message) return;

    // Add User Message to UI
    appendMessage(message, 'user');
    input.value = '';

    // Show Typing Indicator
    const typingIndicator = document.getElementById('typing-indicator');
    typingIndicator.classList.remove('hidden');
    scrollChat();

    try {
        const user = JSON.parse(localStorage.getItem('user'));
        const lmpDate = new Date(user.profile.lmp);
        const today = new Date();
        const week = Math.floor(Math.abs(today - lmpDate) / (7 * 24 * 60 * 60 * 1000));

        const res = await apiFetch('/api/chat', {
            method: 'POST',
            body: JSON.stringify({ message, week })
        });

        const data = await res.json();

        // Hide Indicator & Add Bot Message
        typingIndicator.classList.add('hidden');
        appendMessage(data.response, 'bot');

    } catch (err) {
        console.error("Chat Error:", err);
        typingIndicator.classList.add('hidden');
        appendMessage("I'm sorry, Mama. I'm having trouble connecting to my thoughts right now. 🌸", 'bot');
    }
}

// 4. Append Message to UI
function appendMessage(text, sender) {
    const container = document.getElementById('chatbot-messages');
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${sender}`;
    msgDiv.innerHTML = formatAIResponse(text);
    container.appendChild(msgDiv);
    scrollChat();
}

// 5. Scroll to Bottom
function scrollChat() {
    const container = document.getElementById('chatbot-messages');
    container.scrollTop = container.scrollHeight;
}

// 6. Format AI Response (handle simple markdown or line breaks)
function formatAIResponse(text) {
    return text.replace(/\n/g, '<br>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>');
}

// 7. Load History from Firestore
async function loadChatHistory() {
    try {
        const res = await apiFetch('/api/chat/history');
        const history = await res.json();

        const container = document.getElementById('chatbot-messages');
        if (history.length > 0) {
            container.innerHTML = '';
            history.forEach(h => {
                appendMessage(h.message, 'user');
                appendMessage(h.response, 'bot');
            });
        }
    } catch (err) {
        console.error("Failed to load history:", err);
    }
}

// 8. Clear Chat
async function clearChat() {
    if (!confirm('Are you sure you want to clear your chat history?')) return;

    try {
        await apiFetch('/api/chat/clear', { method: 'DELETE' });
        document.getElementById('chatbot-messages').innerHTML = `
            <div class="message bot">
                Chat cleared! ✨ I'm ready for new questions. How can I help you today? 🌸
            </div>
        `;
    } catch (err) {
        console.error("Failed to clear chat:", err);
    }
}

// 9. Voice-to-Text (Web Speech API)
function startVoiceRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        alert('Your browser does not support voice recognition. Please try Chrome/Edge.');
        return;
    }

    if (!recognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => {
            isRecording = true;
            document.getElementById('voice-btn').classList.add('recording');
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            document.getElementById('chat-input').value = transcript;
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error', event.error);
            stopRecording();
        };

        recognition.onend = () => {
            stopRecording();
        };
    }

    if (isRecording) {
        recognition.stop();
    } else {
        recognition.start();
    }
}

function stopRecording() {
    isRecording = false;
    document.getElementById('voice-btn').classList.remove('recording');
}

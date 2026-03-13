// Utility: Format Date
function formatDate(date) {
    if (!date) return 'Not set';
    return new Date(date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Global API fetch wrapper with Auth
async function apiFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (!token && !url.includes('/auth/')) {
        window.location.href = '/login.html';
        return;
    }

    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login.html';
        return;
    }

    return response;
}

// Navigation Logic
function showSection(sectionId) {
    const sections = ['dashboard', 'hydration', 'medicine', 'mood', 'diet', 'community', 'alerts', 'risk', 'kicks', 'insights', 'fetus'];
    sections.forEach(s => {
        const div = document.getElementById(`${s}Section`);
        if (div) div.style.display = s === sectionId ? 'block' : 'none';
        const link = document.querySelector(`.nav-links a[onclick*="${s}"]`);
        if (link) link.classList.toggle('active', s === sectionId);
    });
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login.html';
}

// Global State
let selectedMood = '';

// 1. Dashboard & Week Calculation
async function initDashboard() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/login.html';
        return;
    }

    const res = await apiFetch('/api/auth/user');
    const user = await res.json();
    localStorage.setItem('user', JSON.stringify(user));

    if (!user.profile.lmp) {
        window.location.href = '/index.html';
        return;
    }

    const lmpDate = new Date(user.profile.lmp);
    const today = new Date();

    const diffTime = Math.abs(today - lmpDate);
    const currentWeek = Math.floor(diffTime / (7 * 24 * 60 * 60 * 1000));
    const eddDate = new Date(lmpDate.getTime() + 280 * 24 * 60 * 60 * 1000);

    document.getElementById('welcomeHeader').innerText = `Good morning, ${user.profile.name || 'Mama'}! ✨`;
    document.getElementById('currentWeekNum').innerText = `Week ${currentWeek}`;
    document.getElementById('eddText').innerText = `Expected Delivery: ${formatDate(eddDate)}`;

    loadHydrationSummary();
    loadMedicineSummary();
    loadLatestMood();
    loadDiet(currentWeek);
    loadWeeklyInfo(currentWeek);
    loadMedicalReminders();
    checkAppointment();
    
    // Initialize Fetus Development features
    if (typeof initFetusDashboard === 'function') initFetusDashboard(currentWeek);
    if (typeof initFetusTimeline === 'function') initFetusTimeline(currentWeek);
}

// 1.2 Appointment check
async function checkAppointment() {
    const res = await apiFetch('/api/medical/check-appointment');
    if (res.ok) {
        const data = await res.json();
        if (data.isAppointmentToday) {
            triggerCelebration("Appointment Today! 🏥", "Today is your doctor's appointment. Keep your medical details updated!");
            // Redirect to medical update after a delay or show a specific button
            setTimeout(() => {
                if (confirm("Would you like to update your medical details now?")) {
                    window.location.href = 'medical.html';
                }
            }, 3000);
        }
    }
}

// 1.3 Medical Reminders (Daily meds & exercises)
async function loadMedicalReminders() {
    const res = await apiFetch('/api/medical');
    if (res.ok) {
        const profile = await res.json();
        const alertContainer = document.getElementById('alertsContainer');
        const todayStr = new Date().toDateString();
        const currentHour = new Date().getHours();

        // Helper to check if reminder is dismissed for this hour or day
        const isDismissed = (id) => {
            const dismissedAt = localStorage.getItem(`dismissed_${id}`);
            if (!dismissedAt) return false;
            const lastDismissedDate = new Date(parseInt(dismissedAt));
            // User requirement: "reminder once for 1 hour"
            // If it was dismissed less than an hour ago, don't show it
            return (Date.now() - parseInt(dismissedAt)) < (60 * 60 * 1000);
        };

        // Clear only the medical-related alerts before repopulating
        const existingMedicalAlerts = alertContainer.querySelectorAll('.medical-alert');
        existingMedicalAlerts.forEach(a => a.remove());

        // Add medicines reminder
        if (profile.medicines && profile.medicines.length > 0) {
            profile.medicines.forEach(med => {
                const medId = `med_${med.replace(/\s+/g, '_')}`;
                if (!isDismissed(medId)) {
                    const medAlert = document.createElement('div');
                    medAlert.className = 'alert-item alert-info medical-alert';
                    medAlert.innerHTML = `
                        <i class="fas fa-pills alert-icon"></i>
                        <div class="alert-content" style="flex: 1;">
                            <strong>Medicine:</strong> Don't forget to take: ${med}
                        </div>
                        <button onclick="markReminderDone('${medId}')" class="btn btn-primary" style="padding: 5px 10px; font-size: 0.8rem;">Done</button>
                    `;
                    alertContainer.prepend(medAlert);
                }
            });
        }

        // Add exercise reminder
        if (profile.exercises) {
            const exeId = 'exercise_rem';
            if (!isDismissed(exeId)) {
                const exeAlert = document.createElement('div');
                exeAlert.className = 'alert-item alert-success medical-alert';
                exeAlert.innerHTML = `
                    <i class="fas fa-running alert-icon"></i>
                    <div class="alert-content" style="flex: 1;">
                        <strong>Exercise:</strong> ${profile.exercises}
                    </div>
                    <button onclick="markReminderDone('${exeId}')" class="btn btn-primary" style="padding: 5px 10px; font-size: 0.8rem;">Done</button>
                `;
                alertContainer.prepend(exeAlert);
            }
        }

        // Appointment reminder in Alerts tab too
        const apptRes = await apiFetch('/api/medical/check-appointment');
        if (apptRes.ok) {
            const apptData = await apptRes.json();
            if (apptData.isAppointmentToday) {
                const apptId = 'appointment_today';
                if (!isDismissed(apptId)) {
                    const apptAlert = document.createElement('div');
                    apptAlert.className = 'alert-item alert-danger medical-alert';
                    apptAlert.innerHTML = `
                        <i class="fas fa-calendar-check alert-icon"></i>
                        <div class="alert-content" style="flex: 1;">
                            <strong>Appointment Today!</strong> Head over to your clinic.
                        </div>
                        <button onclick="markReminderDone('${apptId}')" class="btn btn-primary" style="padding: 5px 10px; font-size: 0.8rem;">Done</button>
                    `;
                    alertContainer.prepend(apptAlert);
                }
            }
        }

        // Update badge
        const badge = document.getElementById('alertBadge');
        const count = alertContainer.querySelectorAll('.alert-item').length;
        if (count > 0) {
            badge.innerText = count;
            badge.style.display = 'inline-block';
        } else {
            badge.style.display = 'none';
        }

        // If no alerts left, show the default message
        if (count === 0) {
            alertContainer.innerHTML = '<p style="color: #888;">No new alerts. You\'re doing great, Mama! ✨</p>';
        } else {
            // Remove the default message if it exists
            const emptyMsg = alertContainer.querySelector('p[style*="color: #888"]');
            if (emptyMsg) emptyMsg.remove();
        }
    }
}

function markReminderDone(id) {
    localStorage.setItem(`dismissed_${id}`, Date.now().toString());
    loadMedicalReminders();

    // Optional: browser notification dismissal/re-schedule would go here
}

// Hourly re-check for reminders
setInterval(() => {
    if (localStorage.getItem('token')) {
        loadMedicalReminders();
    }
}, 60 * 1000); // Check every minute to see if a 1-hour window has passed

// 1.1 Weekly Info Logic
async function loadWeeklyInfo(week) {
    const res = await apiFetch(`/api/weekly-info/${week}`);
    const data = await res.json();
    document.getElementById('babyGrowthText').innerText = data.growth;
    document.getElementById('weeklySymptomsText').innerText = data.symptoms;
}

// 2. Hydration Logic
async function loadHydrationSummary() {
    const res = await apiFetch('/api/hydration/today');
    const data = await res.json();
    const goal = 2500;
    const progress = Math.min((data.total / goal) * 100, 100);

    document.getElementById('hydrationProgress').style.width = `${progress}%`;
    document.getElementById('hydrationStats').innerText = `${data.total}ml / ${goal}ml`;

    if (document.getElementById('hydrationSection').style.display !== 'none') {
        document.getElementById('hydrationProgressLarge').style.width = `${progress}%`;
        document.getElementById('hydrationStatsLarge').innerText = `${data.total}ml / ${goal}ml`;
    }

    if (data.total >= goal && !localStorage.getItem('hydrationGoalMet_' + new Date().toDateString())) {
        triggerCelebration("Hydration Hero! 💧", "You've successfully met your daily water intake goal. Your baby says thank you!");
        localStorage.setItem('hydrationGoalMet_' + new Date().toDateString(), 'true');
        generateAlert("Goal Reached! 🌟", "You completed your hydration goal for today.", "success");
    }
}

async function addWater() {
    const amount = document.getElementById('waterInMls').value;
    if (!amount) return alert('Please enter amount');

    await apiFetch('/api/hydration', {
        method: 'POST',
        body: JSON.stringify({ amount })
    });

    document.getElementById('waterInMls').value = '';
    loadHydrationSummary();
}

async function addWaterPreset(amount) {
    await apiFetch('/api/hydration', {
        method: 'POST',
        body: JSON.stringify({ amount })
    });
    loadHydrationSummary();
}

// 3. Medicine Logic
async function loadMedicineSummary() {
    const res = await apiFetch('/api/medicine');
    const meds = await res.json();
    const miniList = document.getElementById('medicineMiniList');
    miniList.innerHTML = meds.slice(0, 3).map(m => `<li><i class="fas fa-check-circle" style="color: ${m.takenToday ? 'var(--secondary)' : '#ddd'}"></i> ${m.name} - ${m.time}</li>`).join('');

    const container = document.getElementById('medicineListContainer');
    container.innerHTML = meds.map(m => `
        <div class="card">
            <h4>${m.name}</h4>
            <p>${m.dosage} @ ${m.time}</p>
            <p style="font-size: 0.8rem; color: #888;">Ends: ${formatDate(m.endDate)}</p>
            <div style="margin-top: 10px;">
                <button onclick="toggleMedStatus('${m._id}')" class="btn" style="padding: 5px 10px; background: ${m.takenToday ? 'var(--secondary)' : '#eee'}">${m.takenToday ? 'Taken' : 'Mark Taken'}</button>
                <button onclick="deleteMed('${m._id}')" class="btn" style="padding: 5px 10px; background: #ffebee; color: #f44336;">Delete</button>
            </div>
        </div>
    `).join('');
}

async function addMedicine() {
    const name = document.getElementById('medName').value;
    const dosage = document.getElementById('medDosage').value;
    const time = document.getElementById('medTime').value;
    const endDate = document.getElementById('medEnd').value;

    if (!name || !dosage || !time) return alert('Please fill all required fields');

    await apiFetch('/api/medicine', {
        method: 'POST',
        body: JSON.stringify({ name, dosage, time, endDate })
    });

    loadMedicineSummary();
    clearMedForm();
}

function clearMedForm() {
    document.getElementById('medName').value = '';
    document.getElementById('medDosage').value = '';
    document.getElementById('medTime').value = '';
    document.getElementById('medEnd').value = '';
}

async function toggleMedStatus(id) {
    await apiFetch(`/api/medicine/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ takenToday: true }) // Simplified for demo
    });
    loadMedicineSummary();
}

// 4. Mood Logic
function selectMood(mood, btn) {
    selectedMood = mood;
    document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
}

async function saveMood() {
    if (!selectedMood) return alert('Please select a mood');
    const notes = document.getElementById('moodNotes').value;

    await apiFetch('/api/mood', {
        method: 'POST',
        body: JSON.stringify({ mood: selectedMood, notes })
    });

    document.getElementById('moodNotes').value = '';
    loadLatestMood();
    loadMoodHistory();
}

async function loadLatestMood() {
    const res = await apiFetch('/api/mood');
    const moods = await res.json();
    const latest = moods[moods.length - 1];
    const display = document.getElementById('latestMoodDisplay');
    const sugg = document.getElementById('moodSuggestionText');

    if (!latest) {
        display.innerText = 'No entries yet';
        return;
    }

    const icons = { 'Happy': '😊', 'Sad': '😢', 'Irritated': '😠', 'Anxious': '😰', 'Tired': '😴' };
    display.innerText = `${icons[latest.mood] || ''} ${latest.mood}`;

    let tip = '';
    if (latest.mood === 'Anxious') tip = "Try a 5-minute breathing exercise. 🧘‍♀️";
    else if (latest.mood === 'Sad') tip = "A short walk might brighten your day. 🌸";
    else if (latest.mood === 'Irritated') tip = "Listen to some calming music. 🎵";
    else if (latest.mood === 'Tired') tip = "It's time for a cozy power nap. 😴";
    else tip = "Keep smiling! You're doing great. ✨";

    sugg.innerText = `Tip: ${tip}`;
}

async function loadMoodHistory() {
    const res = await apiFetch('/api/mood');
    const moods = await res.json();
    const history = document.getElementById('moodHistoryList');
    history.innerHTML = moods.reverse().map(m => `
        <div class="card" style="margin-bottom: 10px;">
            <strong>${m.mood}</strong> - ${m.date}
            <p style="font-size: 0.9rem;">${m.notes || 'No notes added.'}</p>
        </div>
    `).join('');
}

// 5. Community Logic
async function loadPosts() {
    const res = await apiFetch('/api/posts');
    const posts = await res.json();
    const container = document.getElementById('postsContainer');
    container.innerHTML = posts.map(p => `
        <div class="card post" style="margin-bottom: 1.5rem;">
            <div style="display: flex; align-items: center; margin-bottom: 10px;">
                <div style="width: 40px; height: 40px; background: var(--primary-pink); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; margin-right: 12px; font-weight: bold;">${p.authorName[0].toUpperCase()}</div>
                <div>
                    <h4 style="margin: 0;">${p.authorName}</h4>
                    <span style="font-size: 0.7rem; color: #888;">${new Date(p.createdAt).toLocaleString()}</span>
                </div>
            </div>
            <p class="post-content">${p.content}</p>
            <div class="post-actions">
                <span><i class="fas fa-heart"></i> ${p.likes}</span>
                <span><i class="fas fa-comment"></i> ${p.comments.length}</span>
            </div>
        </div>
    `).join('');
}

async function createPost() {
    const content = document.getElementById('postContent').value;
    if (!content) return alert('Cannot post empty content');

    await apiFetch('/api/posts', {
        method: 'POST',
        body: JSON.stringify({ content })
    });

    document.getElementById('postContent').value = '';
    loadPosts();
}

// 6. Diet Logic
async function loadDiet(week) {
    const res = await apiFetch(`/api/diet/${week}`);
    const data = await res.json();
    const container = document.getElementById('dietContainer');
    container.innerHTML = `
        <h3>Trimester ${data.trimester.slice(-1)} Recommendations</h3>
        <p>Based on your current week (${week}), here are some foods to focus on:</p>
        <ul style="margin-top: 1rem; list-style: inside;">
            ${data.suggestions.map(s => `<li>${s}</li>`).join('')}
        </ul>
    `;
}

// 7. Achievement & Alert System
function triggerCelebration(title, message) {
    document.getElementById('achievementTitle').innerText = title;
    document.getElementById('achievementMsg').innerText = message;
    const modal = document.getElementById('celebrationModal');
    modal.style.display = 'flex';
    setTimeout(() => modal.querySelector('.modal-content').classList.add('show'), 10);
}

function closeCelebration() {
    const modal = document.getElementById('celebrationModal');
    modal.querySelector('.modal-content').classList.remove('show');
    setTimeout(() => modal.style.display = 'none', 300);
}

async function generateAlert(title, message, type = 'info') {
    // In-memory alerts for now or can be added to DB if needed
    console.log(`Alert: ${title} - ${message}`);
}

// Init everything
window.addEventListener('DOMContentLoaded', () => {
    initDashboard();

    if ("Notification" in window) {
        Notification.requestPermission();
    }
});

// Watch for section changes to refresh data
const originalShowSection = showSection;
window.showSection = function (id) {
    originalShowSection(id);
    if (id === 'hydration') loadHydrationSummary();
    if (id === 'medicine') loadMedicineSummary();
    if (id === 'mood') { loadLatestMood(); loadMoodHistory(); }
    if (id === 'community') loadPosts();
    if (id === 'kicks') loadKickStats();
    if (id === 'insights') loadHealthInsights();
    if (id === 'fetus') {
        const user = JSON.parse(localStorage.getItem('user'));
        if (user && user.profile.lmp) {
            const lmpDate = new Date(user.profile.lmp);
            const today = new Date();
            const currentWeek = Math.floor(Math.abs(today - lmpDate) / (7 * 24 * 60 * 60 * 1000));
            if (typeof initFetusTimeline === 'function') initFetusTimeline(currentWeek);
        }
    }
};
// 8. AI Chatbot Logic
function toggleChat() {
    const chatWindow = document.getElementById('chatWindow');
    const isVisible = chatWindow.style.display === 'flex';
    chatWindow.style.display = isVisible ? 'none' : 'flex';
}

function handleChatKey(e) {
    if (e.key === 'Enter') sendMessage();
}

async function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    if (!message) return;

    // Add user message to UI
    appendMessage(message, 'user');
    input.value = '';

    // Show loading
    document.getElementById('chatLoading').style.display = 'block';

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

        appendMessage(data.response, 'bot');
    } catch (err) {
        console.error("Chat Error:", err);
        appendMessage("I'm sorry, Mama. I'm having trouble connecting right now. 🌸", 'bot');
    } finally {
        document.getElementById('chatLoading').style.display = 'none';
    }
}

function appendMessage(text, sender) {
    const container = document.getElementById('chatMessages');
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${sender}`;
    msgDiv.innerText = text;
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
}

// --- Risk Assessment Logic ---

async function submitRiskAssessment() {
    const data = {
        age: parseInt(document.getElementById('riskAge').value),
        pregnancyWeek: parseInt(document.getElementById('riskWeek').value),
        weight: parseFloat(document.getElementById('riskWeight').value),
        height: parseFloat(document.getElementById('riskHeight').value) || null,
        isFirstPregnancy: document.getElementById('riskFirstPregnancy').value === 'true',
        multiplePregnancy: document.getElementById('riskMultiplePregnancy').value === 'true',
        systolicBP: parseInt(document.getElementById('riskSystolic').value),
        diastolicBP: parseInt(document.getElementById('riskDiastolic').value),
        bloodSugar: parseFloat(document.getElementById('riskSugar').value),
        hemoglobin: parseFloat(document.getElementById('riskHemoglobin').value),
        weightGain: parseFloat(document.getElementById('riskWeightGain').value) || null,
        symptoms: Array.from(document.querySelectorAll('.risk-symptom:checked')).map(cb => cb.value)
    };

    // Basic validation
    if (isNaN(data.age) || isNaN(data.pregnancyWeek) || isNaN(data.systolicBP) || isNaN(data.diastolicBP) || isNaN(data.bloodSugar) || isNaN(data.hemoglobin)) {
        return alert('Please fill in all required health data fields.');
    }

    try {
        const res = await apiFetch('/api/risk-assessment', {
            method: 'POST',
            body: JSON.stringify(data)
        });

        if (res.ok) {
            const result = await res.json();
            displayRiskResult(result);
        } else {
            alert('Error processing assessment. Please try again.');
        }
    } catch (err) {
        console.error("Risk Submission Error:", err);
        alert('Server Error. Please try again later.');
    }
}

function displayRiskResult(result) {
    document.getElementById('riskAssessmentForm').style.display = 'none';
    const panel = document.getElementById('riskResultPanel');
    panel.style.display = 'block';

    const indicator = document.getElementById('riskLevelIndicator');
    const text = document.getElementById('riskLevelText');
    const emergencyBtns = document.getElementById('emergencyButtons');

    text.innerText = `RISK LEVEL: ${result.riskLevel}`;

    // UI Styling based on Risk Level
    if (result.riskLevel === 'HIGH') {
        indicator.style.background = '#ef5350'; // Red
        emergencyBtns.style.display = 'flex';
        triggerCelebration("Medical Alert! 🚨", "Your assessment shows high-risk factors. Please check the suggestions and consult a doctor immediately.");
    } else if (result.riskLevel === 'MODERATE') {
        indicator.style.background = '#ffca28'; // Yellow
        text.style.color = '#333';
        emergencyBtns.style.display = 'none';
    } else {
        indicator.style.background = '#66bb6a'; // Green
        emergencyBtns.style.display = 'none';
    }

    // Populate Risks
    const riskList = document.getElementById('detectedRisksList');
    riskList.innerHTML = result.detectedRisks.length > 0
        ? result.detectedRisks.map(r => `<li><i class="fas fa-exclamation-circle" style="color: ${result.riskLevel === 'HIGH' ? '#ef5350' : '#ffa000'}"></i> ${r}</li>`).join('')
        : '<li><i class="fas fa-check-circle" style="color: #66bb6a"></i> No major risks detected.</li>';

    // Populate Recommendations
    const recList = document.getElementById('riskRecommendationsList');
    recList.innerHTML = result.recommendations.map(r => `<li>${r}</li>`).join('');

    // Scroll to top of panel
    panel.scrollIntoView({ behavior: 'smooth' });
}

function findNearestHospital() {
    window.open(`https://www.google.com/maps/search/hospitals+near+me`, '_blank');
}

// --- Baby Kick Logic ---

async function recordKick() {
    try {
        const res = await apiFetch('/api/kicks/record', { method: 'POST' });
        if (res.ok) {
            loadKickStats();
        }
    } catch (err) {
        console.error("Kick Error:", err);
    }
}

async function loadKickStats() {
    try {
        const [todayRes, historyRes] = await Promise.all([
            apiFetch('/api/kicks/today'),
            apiFetch('/api/kicks/history')
        ]);

        const todayData = await todayRes.json();
        const historyData = await historyRes.json();

        displayKickStatus(todayData.kickCount);
        renderKickChart(historyData);
    } catch (err) {
        console.error("Load Kick Stats Error:", err);
    }
}

function displayKickStatus(count) {
    const countEl = document.getElementById('todayKickCount');
    const indicator = document.getElementById('kickStatusIndicator');
    const text = document.getElementById('kickStatusText');
    const subtext = document.getElementById('kickStatusSubtext');

    countEl.innerText = count;

    if (count >= 10) {
        indicator.style.borderColor = '#66bb6a'; // Green
        text.innerText = "Baby movement appears normal";
        subtext.innerText = "You're doing great, Mama! ✨";
    } else if (count >= 5) {
        indicator.style.borderColor = '#ffca28'; // Yellow
        text.innerText = "Movement slightly low";
        subtext.innerText = "Continue monitoring throughout the day.";
    } else {
        indicator.style.borderColor = '#ef5350'; // Red
        text.innerText = "Low baby movement detected";
        subtext.innerText = "If kicks are less than 5 by evening, please consult a doctor.";
    }
}

function renderKickChart(history) {
    const chart = document.getElementById('kickHistoryChart');
    const labels = document.getElementById('kickHistoryLabels');

    if (!chart || !labels) return;

    chart.innerHTML = '';
    labels.innerHTML = '';

    const maxKicks = Math.max(...history.map(h => h.kickCount), 10);

    history.forEach(day => {
        const height = (day.kickCount / maxKicks) * 100;
        const bar = document.createElement('div');
        bar.style.width = '30px';
        bar.style.height = `${height}%`;
        bar.style.background = day.kickCount >= 10 ? '#66bb6a' : (day.kickCount >= 5 ? '#ffca28' : '#ef5350');
        bar.style.borderRadius = '5px 5px 0 0';
        bar.title = `${day.date}: ${day.kickCount} kicks`;
        chart.appendChild(bar);

        const dateObj = new Date(day.date);
        const label = document.createElement('span');
        label.innerText = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
        labels.appendChild(label);
    });
}

// --- Health Insights Logic ---

async function loadHealthInsights() {
    try {
        const res = await apiFetch('/api/health-insights');
        const insights = await res.json();
        const container = document.getElementById('insightsContainer');

        if (insights.length === 0) {
            container.innerHTML = `
                <div class="card" style="text-align: center; padding: 3rem;">
                    <i class="fas fa-check-circle" style="font-size: 3rem; color: #66bb6a; margin-bottom: 1rem;"></i>
                    <p style="color: #333;">No concerning patterns detected. You're doing great! ✨</p>
                </div>
            `;
            return;
        }

        container.innerHTML = insights.map(i => `
            <div class="card" style="border-left: 5px solid ${i.type === 'EMERGENCY_ESCALATION' ? '#d32f2f' : (i.type === 'CLUSTER' ? '#ef5350' : '#ffa000')}; margin-bottom: 1rem;">
                <div style="display: flex; gap: 15px;">
                    <i class="fas ${i.type === 'PATTERN' ? 'fa-chart-line' : 'fa-exclamation-triangle'}" style="font-size: 1.5rem; color: ${i.type === 'EMERGENCY_ESCALATION' ? '#d32f2f' : '#ef5350'}"></i>
                    <div>
                        <h4 style="margin: 0; color: #333;">${i.type.replace('_', ' ')}</h4>
                        <p style="margin-top: 5px;">${i.message}</p>
                        <div style="margin-top: 10px; padding: 10px; background: #fff8e1; border-radius: 5px; font-size: 0.9rem;">
                            <strong>Recommendation:</strong> ${i.recommendation}
                        </div>
                        ${i.type === 'EMERGENCY_ESCALATION' ? `
                            <button onclick="showSection('risk')" class="btn" style="margin-top: 10px; background: #ef5350; color: white;">Check Symptoms & Find Hospital</button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `).join('');

        // If emergency escalation, trigger celebration as alert
        if (insights.some(i => i.type === 'EMERGENCY_ESCALATION')) {
            triggerCelebration("Urgent Health Alert! 🚨", "A combination of low kicks and persistent symptoms has been detected. Please prioritize your safety and consult a doctor.");
        }
    } catch (err) {
        console.error("Load Insights Error:", err);
    }
}

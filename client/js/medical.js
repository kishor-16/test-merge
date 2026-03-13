let prescribedMedicines = [];

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    // Check if updating or initial setup
    try {
        const res = await fetch('/api/medical', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.ok) {
            const profile = await res.json();
            setupUpdateMode(profile);
        }
    } catch (err) {
        console.log('No existing profile found or error fetching.');
    }
});

function setupUpdateMode(profile) {
    document.getElementById('pageTitle').textContent = 'Update Medical Progress';
    document.getElementById('pageSubtitle').textContent = 'Please update your stats after your appointment.';
    document.getElementById('updateFields').style.display = 'block';

    document.getElementById('bp').value = profile.bp;
    document.getElementById('sugar').value = profile.sugarLevel;
    document.getElementById('exercises').value = profile.exercises || '';
    document.getElementById('nextAppointment').value = profile.nextAppointmentDate;

    prescribedMedicines = profile.medicines || [];
    renderMedicines();
}

function addMedicineItem() {
    const input = document.getElementById('medInput');
    const value = input.value.trim();
    if (value && !prescribedMedicines.includes(value)) {
        prescribedMedicines.push(value);
        input.value = '';
        renderMedicines();
    }
}

function removeMedicineItem(index) {
    prescribedMedicines.splice(index, 1);
    renderMedicines();
}

function renderMedicines() {
    const list = document.getElementById('medList');
    list.innerHTML = '';
    prescribedMedicines.forEach((med, index) => {
        const item = document.createElement('div');
        item.className = 'medication-item';
        item.innerHTML = `
            <span>${med}</span>
            <i class="fas fa-times remove-med" onclick="removeMedicineItem(${index})"></i>
        `;
        list.appendChild(item);
    });
}

document.getElementById('medicalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    const bp = document.getElementById('bp').value;
    const sugarLevel = document.getElementById('sugar').value;
    const exercises = document.getElementById('exercises').value;
    const doctorNotes = document.getElementById('doctorNotes') ? document.getElementById('doctorNotes').value : '';
    const nextAppointmentDate = document.getElementById('nextAppointment').value;

    const data = {
        bp,
        sugarLevel,
        medicines: prescribedMedicines,
        exercises,
        doctorNotes,
        nextAppointmentDate
    };

    const isUpdate = document.getElementById('updateFields').style.display === 'block';
    const url = isUpdate ? '/api/medical/update' : '/api/medical';
    const method = isUpdate ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            // Update local storage flag
            const user = JSON.parse(localStorage.getItem('user'));
            user.hasMedicalProfile = true;
            localStorage.setItem('user', JSON.stringify(user));

            alert('Medical profile saved successfully!');
            window.location.href = 'dashboard.html';
        } else {
            const errData = await response.json();
            alert(errData.error || 'Failed to save profile');
        }
    } catch (err) {
        alert('An error occurred. Please try again.');
    }
});

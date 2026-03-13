const express = require('express');
const path = require('path');
const connectDB = require('./db');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to Database
connectDB();

app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));

app.use('/api', routes);

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/index.html'));
});

const cron = require('node-cron');
const MedicalProfile = require('./models/MedicalProfile');

// Daily appointment check cron job (runs at midnight)
cron.schedule('0 0 * * *', async () => {
    console.log('Running daily appointment check...');
    try {
        const today = new Date().toISOString().split('T')[0];
        const profiles = await MedicalProfile.find({ nextAppointmentDate: today });
        profiles.forEach(profile => {
            console.log(`Reminder: User ${profile.userId} has an appointment today.`);
        });
    } catch (err) {
        console.error('Cron Error:', err.message);
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

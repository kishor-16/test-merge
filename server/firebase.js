const admin = require('firebase-admin');
require('dotenv').config();

if (process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_PRIVATE_KEY &&
    process.env.FIREBASE_PRIVATE_KEY !== 'your_private_key' &&
    process.env.FIREBASE_PRIVATE_KEY !== '"your_private_key"') {
    admin.initializeApp({
        credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        })
    });
    console.log('Firebase Admin initialized successfully');
} else {
    console.warn('Firebase configuration missing or invalid. Chat history will not be saved to Firestore.');
}

const db = admin.apps.length ? admin.firestore() : null;

module.exports = { db };

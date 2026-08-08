const express = require('express');
const admin = require('firebase-admin');

const app = express();

// Accept plain text CSV body
app.use(express.text());

// Initialize Firebase using environment variable
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://bike-tracker1677-default-rtdb.firebaseio.com"
});

const db = admin.database();

// Root route to prevent "Cannot GET /" error
app.get('/', (req, res) => {
  res.send('Bike Tracker Bridge is running!');
});

app.post('/log', async (req, res) => {
  try {
    const csv = req.body.trim();
    // Expected CSV format: lat,lng,speed,battery,supply12v,satellites,gforce,ignition
    // Example: "24.860701,67.001099,25,12.4,12.1,8,1.05,1"
    const [lat, lng, speed, battery, supply12v, satellites, gforce, ignition] = csv.split(',');

    if (!lat || !lng) {
      return res.status(400).send('Invalid coordinates');
    }

    const timestamp = Date.now();
    const locationStr = `${lat},${lng}`;

    const telemetryData = {
      location: locationStr,
      speed: parseFloat(speed || 0),
      battery_voltage: parseFloat(battery || 0),
      "12v_supply": parseFloat(supply12v || 0),
      satellites: parseInt(satellites || 0),
      g_force: parseFloat(gforce || 0),
      ignition: parseInt(ignition || 0),
      timestamp: String(timestamp)
    };

    // Write simultaneously to LastLocation and logs
    await db.ref('LastLocation').set({
      location: locationStr,
      updated: String(timestamp)
    });

    await db.ref('logs').push(telemetryData);

    console.log(`[OK] Location logged: ${locationStr}`);
    res.status(200).send('Logged successfully');

  } catch (err) {
    console.error('[Error]:', err.message);
    res.status(500).send('Server Error');
  }
});

// Render automatically assigns PORT via environment variable
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Bridge listening on port ${PORT}`);
});

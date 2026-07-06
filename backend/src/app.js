const express = require('express');
const cors = require('cors');
const requirementRoutes = require('./routes/requirementRoutes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, message: 'OpelsoftDT API is running.' });
});

app.use('/api/requirements', requirementRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

module.exports = app;

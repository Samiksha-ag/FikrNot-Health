import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import mongoose from 'mongoose';
import connectDB from './config/db.js';

// Load variables from server/.env into process.env
dotenv.config({ quiet: true });

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Security headers on every response
app.use(helmet());

// Only our own frontend is allowed to call this API from a browser
app.use(cors({ origin: CLIENT_URL }));

// Parse JSON request bodies (limit keeps huge payloads out)
app.use(express.json({ limit: '1mb' }));

// Health check - confirms the server and database are up (locally and on Render)
app.get('/api/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({
    status: 'ok',
    app: 'FikrNot API',
    database: dbConnected ? 'connected' : 'disconnected',
  });
});

// Unknown routes
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Central error handler - Express 5 sends async errors here automatically
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

// Connect to the database first, then start accepting requests
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`FikrNot API running on http://localhost:${PORT}`);
  });
};

startServer();

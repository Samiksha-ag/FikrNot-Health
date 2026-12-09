import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import multer from 'multer';
import authRoutes from './routes/authRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import labRoutes from './routes/labRoutes.js';
import testRoutes from './routes/testRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import pharmacyRoutes from './routes/pharmacyRoutes.js';
import medicineOrderRoutes from './routes/medicineOrderRoutes.js';
import { startMedicineOrderCleanup } from './services/medicineOrders.js';
import { multerMessage } from './middleware/upload.js';

// Load variables from server/.env into process.env
dotenv.config({ quiet: true });

// Refuse to start without a proper JWT secret - otherwise tokens could be forged
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET is missing or too short (min 32 characters). Check server/.env');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const isProduction = process.env.NODE_ENV === 'production';

// On Render the app sits behind one proxy; this lets rate limiting see the real user IP.
// Not enabled locally, so nobody can fake their IP with an X-Forwarded-For header.
if (isProduction) app.set('trust proxy', 1);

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

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/labs', labRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/pharmacies', pharmacyRoutes);
app.use('/api/medicine-orders', medicineOrderRoutes);

// Unknown routes
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Central error handler - Express 5 sends async errors here automatically
app.use((err, req, res, next) => {
  // Duplicate key (e.g. same email registered twice at the same moment)
  if (err.code === 11000) {
    return res.status(409).json({ message: 'This record already exists' });
  }
  // Problem with uploaded files (too big, too many, wrong field)
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ message: multerMessage(err) });
  }
  // A badly formed id, e.g. /api/admin/doctors/abc
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id' });
  }
  // Mongoose validation failed
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)[0]?.message || 'Invalid data';
    return res.status(400).json({ message });
  }

  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);

  // Never leak internal error details to users in production
  const message = status >= 500 && isProduction ? 'Something went wrong' : err.message;
  // Our own errors may carry a short code the client can react to (e.g. 'DEMO_PROVIDER')
  const code = status < 500 && typeof err.code === 'string' ? err.code : undefined;
  res.status(status).json({ message, ...(code && { code }) });
});

// Connect to the database first, then start accepting requests
const startServer = async () => {
  await connectDB();
  // Close old medicine requests and delete prescription photos whose time is up (then every hour)
  startMedicineOrderCleanup();
  app.listen(PORT, () => {
    console.log(`FikrNot API running on http://localhost:${PORT}`);
  });
};

startServer();

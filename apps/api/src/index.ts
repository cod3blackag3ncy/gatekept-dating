import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/logger';
import { authRouter } from './routes/auth';
import { profileRouter } from './routes/profile';
import { matchRouter } from './routes/match';
import { messageRouter } from './routes/message';
import { reportRouter } from './routes/report';
import { adminRouter } from './routes/admin';
import { startMessageCleanupJob } from './services/cleanup';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://gatekept.vercel.app', 'https://*.vercel.app']
    : ['http://localhost:3000', 'http://localhost:3002'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Stricter rate limit for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many auth attempts, please try again later'
});

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
app.use(morgan('combined'));
app.use(requestLogger);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/auth', authLimiter, authRouter);
app.use('/profile', profileRouter);
app.use('/matches', matchRouter);
app.use('/messages', messageRouter);
app.use('/reports', reportRouter);
app.use('/admin', adminRouter);

// Error handling
app.use(errorHandler);

// Start cleanup job for expired messages
startMessageCleanupJob();

// Start server
app.listen(PORT, () => {
  console.log(`🚀 API server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🧪 Mock mode: ${process.env.MOCK_AUTH === 'true' ? 'ON' : 'OFF'}`);
});

export default app;
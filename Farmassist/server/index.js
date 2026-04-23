import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import farmRoutes from './routes/farm.js';
import userRoutes from './routes/user.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

const corsOriginValidator = (origin, callback) => {
  // Allow requests with no origin (like mobile apps or curl requests)
  if (!origin) {
    return callback(null, true);
  }

  // Check against allowed patterns
  const localHostPattern = /^http:\/\/localhost(:\d+)?$/;
  const mobilePattern = /^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/;
  const productionUrl = process.env.ALLOWED_ORIGIN || 'https://farmassist.example.com';

  if (localHostPattern.test(origin) || mobilePattern.test(origin) || origin === productionUrl) {
    callback(null, true);
  } else {
    console.warn(`[CORS] Blocked origin: ${origin}`);
    callback(null, false);
  }
};

app.use(cors({
  origin: corsOriginValidator,
  credentials: true,
}));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/farm', farmRoutes);
app.use('/api/user', userRoutes);

// global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

app.listen(PORT, () => {
  console.log(`Server running: http://localhost:${PORT}/api`);
});

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import mongoose from 'mongoose';

import { apiLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import ownerRoutes from './routes/ownerRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

const app = express();

app.set('trust proxy', 1);

const PRODUCTION_FRONTEND_ORIGINS = [
  'https://autoz-payments-web-app.vercel.app',
];

function buildAllowedOrigins() {
  const envOrigins = [
    process.env.FRONTEND_URL,
    process.env.CLIENT_URL,
    process.env.ALLOWED_ORIGINS,
  ]
    .filter(Boolean)
    .join(',')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter((origin) => origin && origin !== '*');

  const isLocalDev = process.env.NODE_ENV !== 'production' && !process.env.RENDER;
  const defaults = isLocalDev
    ? [...PRODUCTION_FRONTEND_ORIGINS, 'http://localhost:5173']
    : PRODUCTION_FRONTEND_ORIGINS;

  return new Set([...defaults, ...envOrigins]);
}

const allowedOrigins = buildAllowedOrigins();

const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser requests (curl, server-to-server, Render health checks)
    if (!origin) return callback(null, true);

    const normalized = origin.trim().replace(/\/$/, '');
    if (allowedOrigins.has(normalized)) {
      return callback(null, true);
    }

    if (
      process.env.NODE_ENV !== 'production' &&
      !process.env.RENDER &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)
    ) {
      return callback(null, true);
    }

    // Disallow cleanly without throwing an unhandled 500 error
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Content-Disposition'],
  optionsSuccessStatus: 204,
};

// Execute CORS & preflight handling before security, rate-limit, and route middleware
app.use(cors(corsOptions));
app.options('/{*path}', cors(corsOptions));

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' || process.env.RENDER ? 'combined' : 'dev'));
}

const MONGOOSE_STATE_LABELS = {
  0: 'Disconnected',
  1: 'Connected',
  2: 'Connecting',
  3: 'Disconnecting',
};

function getDatabaseHealth() {
  const readyState = mongoose.connection.readyState;
  return {
    isConnected: readyState === 1,
    database: MONGOOSE_STATE_LABELS[readyState] || 'Disconnected',
  };
}

app.get('/', (_req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: 'AUTOZ API is running successfully 🚀',
      application: 'AUTOZ',
      status: 'Online',
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

app.use('/api', apiLimiter);

app.get('/api/health', (_req, res, next) => {
  try {
    const { isConnected, database } = getDatabaseHealth();
    res.status(isConnected ? 200 : 503).json({
      success: isConnected,
      message: isConnected ? 'AUTOZ Backend is healthy' : 'AUTOZ Backend database unavailable',
      database,
      status: isConnected ? 'Operational' : 'Degraded',
    });
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/owner', ownerRoutes);
app.use('/api/notifications', notificationRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;

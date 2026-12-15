import { rateLimit } from 'express-rate-limit';

const isTest = () => process.env.NODE_ENV === 'test';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isTest,
  message: { message: 'Too many requests from this IP. Please try again later.' },
});

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isTest,
  message: { message: 'Too many login attempts. Please wait 15 minutes and try again.' },
});

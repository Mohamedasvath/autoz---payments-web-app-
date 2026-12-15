import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;

function validateEnvironment() {
  if (!process.env.MONGO_URI?.trim()) {
    throw new Error(
      'Missing MONGO_URI environment variable. Set your MongoDB Atlas URI in backend/.env.'
    );
  }

  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret === 'YOUR_SECURE_RANDOM_SECRET') {
    throw new Error(
      'Missing or placeholder JWT_SECRET in backend/.env. Set a secure random JWT_SECRET.'
    );
  }

  if (process.env.NODE_ENV === 'production' && secret.length < 16) {
    throw new Error('JWT_SECRET must be at least 16 characters long in production.');
  } else if (secret.length < 16) {
    console.warn('Warning: JWT_SECRET is shorter than 16 characters. Use a longer secret in production.');
  }
}

async function startServer() {
  try {
    validateEnvironment();
    await connectDB();

    app.listen(PORT, () => {
      console.log(
        `AUTOZ API server running on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`
      );
    });
  } catch (error) {
    console.error('Failed to start AUTOZ server:', error.message);
    process.exit(1);
  }
}

startServer();

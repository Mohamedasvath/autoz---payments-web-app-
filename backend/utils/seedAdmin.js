import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Setting from '../models/Setting.js';

/**
 * Creates the initial admin account ONLY if none exists and env vars are configured.
 */
export async function ensureInitialAdmin() {
  const adminCount = await User.countDocuments({ role: 'admin' });
  if (adminCount > 0) {
    return null;
  }

  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  const name = process.env.INITIAL_ADMIN_NAME?.trim() || 'Autoz Admin';

  if (!email || !password) {
    return null;
  }

  const passwordHash = await User.hashPassword(password);
  const admin = await User.create({
    name,
    email,
    passwordHash,
    role: 'admin',
    isActive: true,
  });

  await Setting.findOneAndUpdate(
    { key: 'global' },
    { $setOnInsert: { key: 'global', companyName: 'Autoz Fleet' } },
    { upsert: true, returnDocument: 'after' }
  );

  console.log(`Initial admin account created for ${email}`);
  return admin;
}

async function runInteractiveSeed() {
  await connectDB();

  const existingAdminCount = await User.countDocuments({ role: 'admin' });
  if (existingAdminCount > 0) {
    console.log('An administrator account already exists. Seed skipped.');
    await mongoose.disconnect();
    process.exit(0);
  }

  const envCreated = await ensureInitialAdmin();
  if (envCreated) {
    await mongoose.disconnect();
    process.exit(0);
  }

  const rl = readline.createInterface({ input, output });
  try {
    console.log('\n--- Autoz Secure Initial Admin Setup ---');
    const name = (await rl.question('Admin Full Name (default: Autoz Admin): ')).trim() || 'Autoz Admin';
    const email = (await rl.question('Admin Email: ')).trim().toLowerCase();
    const password = (await rl.question('Admin Password (min 8 chars): ')).trim();

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      throw new Error('A valid admin email address is required.');
    }
    if (!password || password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    const passwordHash = await User.hashPassword(password);
    await User.create({
      name,
      email,
      passwordHash,
      role: 'admin',
      isActive: true,
    });

    await Setting.findOneAndUpdate(
      { key: 'global' },
      { $setOnInsert: { key: 'global', companyName: 'Autoz Fleet' } },
      { upsert: true, returnDocument: 'after' }
    );

    console.log(`Admin account created successfully for ${email}`);
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('seedAdmin.js')
) {
  runInteractiveSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err.message);
      process.exit(1);
    });
}

import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI;

    if (!uri) {
      throw new Error('MONGO_URI is missing in .env');
    }

    await mongoose.connect(uri, {
      dbName: 'autoz',
      serverSelectionTimeoutMS: 10000,
    });

    console.log('🚀 AUTOZ DATABASE CONNECTED');
    console.log('📦 Database: autoz');
    console.log('☁️ MongoDB Atlas: Connected');
    console.log('✅ Database connection successful');

  } catch (error) {
    console.error('❌ MongoDB Connection Failed:', error.message);
    process.exit(1);
  }
};
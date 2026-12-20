import mongoose from 'mongoose';

export async function connectDB(uri = process.env.MONGODB_URI) {
  try {
    const connection = await mongoose.connect(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.info(`MongoDB Connected: ${connection.connection.host}`);

    return connection;
  } catch (error) {
    throw new Error('Database connection failed', { cause: error });
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
}

export default connectDB;

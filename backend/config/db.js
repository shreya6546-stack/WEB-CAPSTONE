import mongoose from 'mongoose';

const globalForMongoose = globalThis;
if (!globalForMongoose._mongooseCache) {
  globalForMongoose._mongooseCache = { conn: null, promise: null };
}

const connectDB = async () => {
  const cache = globalForMongoose._mongooseCache;
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  const mongoUri = process.env.MONGO_URI || (process.env.VERCEL ? '' : 'mongodb://127.0.0.1:27017/tripora_capstone');
  if (!mongoUri) {
    throw new Error('MONGO_URI environment variable is not configured.');
  }
  if (
    process.env.VERCEL &&
    /^mongodb(\+srv)?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/i.test(mongoUri)
  ) {
    throw new Error('Localhost MONGO_URI is not reachable from Vercel.');
  }

  try {
    if (!cache.promise) {
      cache.promise = mongoose
        .connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
        .then((conn) => {
          console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
          return conn;
        });
    }
    cache.conn = await cache.promise;
    return cache.conn;
  } catch (error) {
    cache.promise = null;
    console.error('MongoDB connection error:', error.message);
    if (process.env.VERCEL) {
      throw error;
    }
    process.exit(1);
  }
};

export default connectDB;

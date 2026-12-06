import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

import connectDB from '../config/db.js';
import User from '../models/User.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Trip from '../models/Trip.js';
import ItineraryItem from '../models/ItineraryItem.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import { seedInitialData } from './seedHelper.js';

const seedDatabase = async () => {
  await connectDB();

  console.log('Clearing existing collections...');
  await Promise.all([
    Review.deleteMany({}),
    Booking.deleteMany({}),
    ItineraryItem.deleteMany({}),
    Trip.deleteMany({}),
    Package.deleteMany({}),
    Destination.deleteMany({}),
    User.deleteMany({}),
  ]);

  await seedInitialData();
  await mongoose.connection.close();
};

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});

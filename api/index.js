import 'dotenv/config';
import connectDB from '../backend/config/db.js';
import app from '../backend/app.js';
import fallbackApp from '../backend/fallback/fallbackApp.js';
import { seedIfEmpty } from '../backend/seed/seedHelper.js';

export default async function handler(req, res) {
  try {
    await connectDB();
    await seedIfEmpty();
    return app(req, res);
  } catch (err) {
    console.warn('[Vercel API] MongoDB unavailable, using in-memory fallback:', err.message);
    return fallbackApp(req, res);
  }
}

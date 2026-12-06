import 'dotenv/config';
import connectDB from '../backend/config/db.js';
import app from '../backend/app.js';
import { seedIfEmpty } from '../backend/seed/seedHelper.js';

export default async function handler(req, res) {
  try {
    await connectDB();
    await seedIfEmpty();
  } catch (err) {
    if (req.url?.startsWith('/api/health')) {
      return res.status(200).json({
        success: true,
        service: 'Tripora Travel Planning & Booking API',
        database: 'disconnected',
        error: err.message,
        timestamp: new Date().toISOString(),
      });
    }
    return res.status(503).json({
      success: false,
      message: `Database unavailable: ${err.message}`,
    });
  }

  return app(req, res);
}

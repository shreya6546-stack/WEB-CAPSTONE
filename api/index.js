import 'dotenv/config';
import connectDB from '../backend/config/db.js';
import app from '../backend/app.js';

export default async function handler(req, res) {
  await connectDB();
  return app(req, res);
}

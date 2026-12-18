import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import connectDB from './src/config/db.js';
import { createApp } from './src/utils/app.js';

dotenv.config({ path: fileURLToPath(new URL('./.env', import.meta.url)) });
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.warn('JWT_SECRET is missing or too short; authentication endpoints will be unavailable.');
}

const app = createApp();

// Connect to DB and start server
const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});
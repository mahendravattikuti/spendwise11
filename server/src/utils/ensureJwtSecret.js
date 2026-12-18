import crypto from 'node:crypto';
import fs from 'node:fs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

const envPath = fileURLToPath(new URL('../../.env', import.meta.url));
if (!fs.existsSync(envPath)) {
  console.error('server/.env is missing. Copy server/.env.example first.');
  process.exit(1);
}

const contents = fs.readFileSync(envPath, 'utf8');
const existingEntry = contents.split(/\r?\n/).find(line => /^\s*JWT_SECRET\s*=/.test(line));
if (existingEntry) {
  const secret = dotenv.parse(Buffer.from(existingEntry)).JWT_SECRET;
  if (!secret || secret.length < 32) {
    console.error('JWT_SECRET already exists but is too short. Replace it with a random value of at least 32 characters.');
    process.exit(1);
  }
  console.log('JWT_SECRET is already configured. Its value was not displayed.');
} else {
  const secret = crypto.randomBytes(48).toString('hex');
  fs.appendFileSync(envPath, `${contents.endsWith('\n') ? '' : '\n'}JWT_SECRET=${secret}\n`, 'utf8');
  console.log('Generated a random JWT_SECRET in server/.env. Its value was not displayed.');
}

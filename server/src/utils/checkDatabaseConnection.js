import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { lookup } from 'node:dns/promises';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const uri = process.env.MONGODB_URI;
if (!uri || /your_mongodb_connection_string|<|>/.test(uri)) {
  console.error('MONGODB_URI is missing or still a placeholder in server/.env.');
  process.exit(1);
}

const protocol = uri.match(/^(mongodb(?:\+srv)?:\/\/)/i)?.[1];
if (!protocol) {
  console.error('MONGODB_URI must start with mongodb:// or mongodb+srv://.');
  process.exit(1);
}

console.log(`URI scheme: valid (${protocol})`);
console.log(`JWT_SECRET configured (at least 32 characters): ${process.env.JWT_SECRET?.length >= 32 ? 'yes' : 'no'}`);
console.log(`SMTP password-reset delivery configured: ${
  Boolean(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_FROM) ? 'yes' : 'no'
}`);

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log('MongoDB connection: successful');
} catch (error) {
  if (error.name === 'MongoParseError') {
    console.error('MongoDB driver rejected the URI syntax (MongoParseError). The URI was not displayed.');
  } else {
    const servers = [...(error.reason?.servers?.entries?.() || [])];
    const serverErrors = servers
      .map(([, server]) => server.error)
      .filter(Boolean)
      .map(serverError => `${serverError.name}${serverError.code ? ` (${serverError.code})` : ''}`);
    const causeSummary = serverErrors.length ? ` Causes: ${[...new Set(serverErrors)].join(', ')}.` : '';
    const dnsResults = await Promise.all(servers.map(async ([host]) => {
      try {
        await lookup(host);
        return 'resolved';
      } catch (dnsError) {
        return dnsError.code || 'failed';
      }
    }));
    const dnsSummary = dnsResults.length ? ` DNS check: ${[...new Set(dnsResults)].join(', ')}.` : '';
    console.error(`MongoDB connection: failed (${error.name}). Check Atlas network access, database user permissions, and the URI in server/.env.${causeSummary}${dnsSummary} The URI was not displayed.`);
  }
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}

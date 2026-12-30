import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Values that have appeared in this repo's examples. They are public, so they
// can never be used to sign real sessions.
const PUBLIC_SECRETS = [
  'wholesync-secret',
  'change-this-in-production-32chars-min',
  'your-super-secure-jwt-secret-min-32-chars',
  'dev-secret-not-for-production',
];

function readJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  const usable = !!secret && secret.length >= 32 && !PUBLIC_SECRETS.includes(secret);
  if (usable) return secret;

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'JWT_SECRET is missing, too short or a published example. Set it to a random value of 32+ characters: openssl rand -hex 32'
    );
  }
  console.warn('JWT_SECRET is not set. Using a random one, so everyone is signed out when the server restarts.');
  return crypto.randomBytes(32).toString('hex');
}

export const JWT_SECRET = readJwtSecret();
export const PORT = Number(process.env.PORT) || 4000;
export const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

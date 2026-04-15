import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-do-not-use-in-production';
const APP_CHECK_TOKEN = process.env.MOCK_APP_CHECK_TOKEN || 'mock-app-check-token-for-dev';

const USERS = {
  user: {
    sub: 'f6e5d4c3-b2a1-4f0e-9d8c-7b6a5f4e3d2c',
    email: 'user@appnation.com',
    role: 'user',
  },
  admin: {
    sub: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    email: 'admin@appnation.com',
    role: 'admin',
  },
};

const type = process.argv[2] || '--user';
const userType = type.replace('--', '') as keyof typeof USERS;

if (!USERS[userType]) {
  console.error('Usage: npx ts-node scripts/generate-jwt.ts --user|--admin');
  process.exit(1);
}

const payload = USERS[userType];
const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '365d' });

console.log(`\n${userType.toUpperCase()} JWT Token:`);
console.log(token);
console.log(`\nExample curl:`);
console.log(`curl -H "Authorization: Bearer ${token}" \\`);
console.log(`     -H "x-firebase-app-check: ${APP_CHECK_TOKEN}" \\`);
console.log(`     -H "x-client-type: web" \\`);
console.log(`     http://localhost:3000/api/chats\n`);

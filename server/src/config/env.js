import dotenv from 'dotenv';

dotenv.config();

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  port: toNumber(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/queuecare',
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || 'queuecare_dev_access_secret_key_2026_32chars',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || 'queuecare_dev_refresh_secret_key_2026_32chars',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  clientOrigin: ((process.env.CLIENT_ORIGIN || 'http://localhost:5173').replace(/\/+$/, '')).replace(/\/+$/, ''),
};

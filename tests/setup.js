process.env.NODE_ENV = 'test';

process.env.JWT_SECRET = 'isolated-test-access-secret-not-for-production';
process.env.JWT_REFRESH_SECRET = 'isolated-test-refresh-secret-not-for-production';

process.env.JWT_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

process.env.FRONTEND_URL = 'http://localhost:5173';

process.env.RATE_LIMIT_MAX_REQUESTS = '10000';
process.env.AUTH_RATE_LIMIT_MAX = '10000';

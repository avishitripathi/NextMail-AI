const path = require('path');
const dotenv = require('dotenv');

// Load server/.env no matter which folder the server is started from.
// Tests set their own variables, so they never read a developer's .env file.
if (process.env.NODE_ENV !== 'test') {
    dotenv.config({ path: path.join(__dirname, '..', '.env'), quiet: true });
}

const isProduction = process.env.NODE_ENV === 'production';

// Settings are read through getters so they always reflect process.env.
const env = {
    isProduction,
    get port() {
        return Number(process.env.PORT) || 3000;
    },
    get mongoUri() {
        // MONGO_URI is the original name used by this project and still works.
        return process.env.MONGODB_URI || process.env.MONGO_URI;
    },
    get jwtSecret() {
        return process.env.JWT_SECRET;
    },
    get clientUrls() {
        const value = process.env.CLIENT_URL || (isProduction ? '' : 'http://localhost:5173');
        return value
            .split(',')
            .map((url) => url.trim().replace(/\/+$/, ''))
            .filter(Boolean);
    },
    get cookieSameSite() {
        const value = (process.env.COOKIE_SAMESITE || 'lax').toLowerCase();
        return ['lax', 'strict', 'none'].includes(value) ? value : 'lax';
    },
    get trustProxy() {
        // Number of reverse proxies in front of the app (needed for real client IPs).
        const value = process.env.TRUST_PROXY;
        if (value === undefined || value === '') return isProduction ? 1 : 0;
        return Number(value) || 0;
    },
};

// Stop at startup with a clear message instead of failing on the first request.
function assertRequiredEnv() {
    const missing = [];
    if (!env.mongoUri) missing.push('MONGODB_URI');
    if (!env.jwtSecret) missing.push('JWT_SECRET');
    if (isProduction && env.clientUrls.length === 0) missing.push('CLIENT_URL');

    if (missing.length) {
        throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }
    if (isProduction && env.jwtSecret.length < 32) {
        throw new Error('JWT_SECRET must be at least 32 characters in production');
    }
    if (!process.env.GROQ_API_KEY) {
        console.warn('Warning: GROQ_API_KEY is not set, so email generation will not work.');
    }
    if (!process.env.BREVO_API_KEY && !(process.env.EMAIL_USER && process.env.EMAIL_PASS)) {
        console.warn('Warning: no email provider is configured, so signup codes cannot be sent.');
    }
}

module.exports = { env, assertRequiredEnv };

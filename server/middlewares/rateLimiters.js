const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const WINDOW_MS = 15 * 60 * 1000;

const createLimiter = (options) =>
    rateLimit({
        windowMs: WINDOW_MS,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        message: { message: 'Too many requests. Please try again in a few minutes.' },
        ...options,
    });

// Created per app instance so that each test starts with fresh counters.
const createAuthLimiters = () => ({
    // All sign-up / login traffic from one IP address
    byIp: createLimiter({ limit: 50 }),
    // Password guessing against one account from one address
    login: createLimiter({
        limit: 10,
        skipSuccessfulRequests: true,
        keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${req.body.email}`,
    }),
});

// Protects the Groq quota. Runs after authentication, so it counts per user.
const createGenerateLimiter = () =>
    createLimiter({ limit: 20, keyGenerator: (req) => String(req.user._id) });

module.exports = { createAuthLimiters, createGenerateLimiter };

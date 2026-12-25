const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

const COOKIE_NAME = 'nextmail_token';
const SESSION_MS = 24 * 60 * 60 * 1000;

const cookieOptions = () => {
    const sameSite = env.cookieSameSite;
    return {
        httpOnly: true, // JavaScript in the page cannot read the token
        secure: env.isProduction || sameSite === 'none', // HTTPS only
        sameSite,
        path: '/',
    };
};

const startSession = (res, user) => {
    const token = jwt.sign({ id: String(user._id), v: user.tokenVersion || 0 }, env.jwtSecret, {
        algorithm: 'HS256',
        expiresIn: SESSION_MS / 1000,
    });
    res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: SESSION_MS });
};

const readSession = (token) => jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });

const endSession = (res) => res.clearCookie(COOKIE_NAME, cookieOptions());

module.exports = { COOKIE_NAME, startSession, readSession, endSession };

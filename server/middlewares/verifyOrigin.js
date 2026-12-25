const { env } = require('../config/env');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// CSRF defence: browsers always send an Origin header on cross-site POSTs,
// so reject state-changing requests that come from any other website.
const verifyOrigin = (req, res, next) => {
    const origin = req.get('Origin');

    if (SAFE_METHODS.has(req.method) || !origin || env.clientUrls.includes(origin)) {
        return next();
    }
    return res.status(403).json({ message: 'Request origin is not allowed' });
};

module.exports = verifyOrigin;

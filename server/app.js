const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const { env } = require('./config/env');
const verifyOrigin = require('./middlewares/verifyOrigin');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const authRoutes = require('./routes/authRoutes');
const aiRoutes = require('./routes/aiRoutes');

function createApp() {
    const app = express();

    app.set('trust proxy', env.trustProxy);

    // Security headers
    app.use(helmet());

    // Only the listed frontend URLs may call the API from a browser.
    app.use(cors({ origin: env.clientUrls, credentials: true }));

    app.use(express.json({ limit: '10kb' }));
    app.use(cookieParser());

    app.get('/api/health', (req, res) => {
        const connected = mongoose.connection.readyState === 1;
        res.status(connected ? 200 : 503).json({
            status: connected ? 'ok' : 'unavailable',
            database: connected ? 'connected' : 'disconnected',
        });
    });

    // Responses contain private data, so they must never be cached.
    app.use('/api', (req, res, next) => {
        res.set('Cache-Control', 'no-store');
        next();
    });

    app.use('/api', verifyOrigin);
    app.use('/api/auth', authRoutes());
    app.use('/api/ai', aiRoutes());

    app.use(notFound);
    app.use(errorHandler);

    return app;
}

module.exports = createApp;

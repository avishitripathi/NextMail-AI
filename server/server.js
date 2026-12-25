const dns = require('dns');
const { env, assertRequiredEnv } = require('./config/env');
const connectDB = require('./config/db');
const createApp = require('./app');

// Some local networks cannot resolve MongoDB Atlas "mongodb+srv" records,
// so use Google DNS during development. Hosting providers do not need this.
if (!env.isProduction) {
    dns.setServers(['8.8.8.8', '8.8.4.4']);
}

async function start() {
    assertRequiredEnv();
    await connectDB(env.mongoUri);

    // 0.0.0.0 makes the server reachable from outside the container (Render).
    createApp().listen(env.port, '0.0.0.0', (error) => {
        if (error) throw error;
        console.log(`Server is running on port ${env.port}`);
    });
}

start().catch((error) => {
    console.error('Failed to start server:', error.message);
    process.exit(1);
});

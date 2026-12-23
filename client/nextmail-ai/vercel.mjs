// Vercel reads this file at build time.
// API_ORIGIN is the Render backend URL, e.g. https://<your-service>.onrender.com
// With it set, the browser calls "/api" on your Vercel domain and Vercel forwards
// the request to Render, so the login cookie stays first-party.
const apiOrigin = process.env.API_ORIGIN?.replace(/\/+$/, '');

// Fail the build with a clear message rather than deploy a site that cannot reach its API
if (process.env.VERCEL && !apiOrigin && !process.env.VITE_API_BASE_URL) {
    throw new Error('Set API_ORIGIN (your Render URL) in the Vercel environment variables');
}

export const config = {
    framework: 'vite',
    rewrites: [
        ...(apiOrigin ? [{ source: '/api/(.*)', destination: `${apiOrigin}/api/$1` }] : []),
        // Single-page app: let React Router handle every other path
        { source: '/(.*)', destination: '/index.html' },
    ],
};

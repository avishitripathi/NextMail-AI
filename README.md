# NextMail AI 📧🤖

NextMail AI is an AI writing assistant for job outreach and professional networking, built with the **MERN stack** and the **Groq API**. From a short prompt it writes a subject line, a cold email, a LinkedIn DM and a follow-up email, and keeps a private history for each user.

<!-- Add your links once deployed -->
[🌐 Live Demo](https://nextmail-ai-alpha.vercel.app/) • [💻 GitHub](https://github.com/avishitripathi/NextMail-AI)

---

## 📸 Preview

| Dashboard | AI Email Generation |
|:---------:|:-------------------:|
| ![Dashboard](screenshots/dashboard.png) | ![Working AI Email Generation](screenshots/working.png) |

## 🚀 Features

* 🌐 **Public dashboard**: visitors can explore the app and sample drafts without an account
* ✨ **AI email generation** with Groq (`openai/gpt-oss-120b`)
* 🔐 **Authentication**: sign up, email verification code, login, logout
* 🍪 **Secure sessions**: JWT in an HTTP-only cookie that survives page refreshes
* 🗂️ **Private history**: each user sees only their own generated emails
* 🛡️ **Hardened API**: input validation, rate limiting, security headers, CORS allow-list
* 📱 **Responsive UI** with loading, error and empty states
* ✅ **Automated tests** for the API and the React app

## 👀 Visitors and members

| | Visitor | Signed in |
| --- | --- | --- |
| Dashboard and "How it works" | Yes | Yes |
| Hand-written sample drafts | Yes | |
| Generate with Groq | Asked to sign up or log in | Yes |
| Saved history | No | Own history only |

The pages are public; the data is not. `/api/ai/*` rejects requests without a valid session, so hiding or changing frontend code grants no access. A visitor's typed prompt is kept in the browser tab so it is still there after signing up.

## 🛠️ Tech Stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, Vite, React Router, Tailwind CSS, Axios |
| Backend | Node.js 22, Express 5, Zod, JSON Web Tokens, bcrypt, Helmet |
| Database | MongoDB (Mongoose) |
| AI | Groq API |
| Email | Gmail SMTP (local) or Brevo HTTPS API (production) |
| Testing | `node:test`, Supertest, Vitest, Testing Library |

## 🏗️ Architecture

```mermaid
flowchart LR
    B[Browser: React app] -->|"/api with HTTP-only cookie"| V[Vercel: static files and /api rewrite]
    V --> E[Render: Express API]
    E --> M[(MongoDB Atlas)]
    E --> G[Groq API]
    E --> P[Brevo email API]
```

A request passes through: security headers → CORS → origin check → rate limit → authentication → validation → controller → error handler.

### Design decisions

* **HTTP-only cookie instead of `localStorage`.** Page scripts cannot read the token, so an injected script cannot steal it.
* **Vercel forwards `/api` to Render.** The browser sees one website, so the cookie is first-party. `vercel.app` and `onrender.com` are different sites, and browsers often block cross-site cookies.
* **The database is checked on every protected request.** A JWT alone cannot be revoked. Each user has a `tokenVersion`; logout increases it, so old tokens stop working.
* **Verification codes are stored as keyed hashes**, expire after 10 minutes and lock after 5 wrong guesses.
* **Unverified accounts expire after 24 hours** through a MongoDB TTL index, so an email address is not blocked forever.
* **Ownership comes from the session.** History is queried by the logged-in user's ID, never by an ID sent by the client.

## 📂 Project Structure

```text
NextMail-AI/
├── client/nextmail-ai/
│   ├── src/
│   │   ├── components/     # Layout, navbar, route guards, form pieces
│   │   ├── context/        # AuthContext (who is logged in)
│   │   ├── pages/          # Dashboard, About, Login, Signup, VerifyOtp
│   │   ├── data/           # Sample drafts and navigation links
│   │   ├── utils/          # Axios client and browser storage
│   │   └── test/
│   ├── vercel.mjs          # API rewrite and SPA routing
│   └── vite.config.js      # Dev proxy
├── server/
│   ├── config/             # Environment and database
│   ├── controllers/        # Auth and AI logic
│   ├── middlewares/        # Auth, validation, rate limits, origin check, errors
│   ├── models/             # User, EmailHistory
│   ├── routes/
│   ├── utils/              # Tokens, codes, email
│   ├── validators/         # Zod schemas
│   ├── tests/
│   ├── app.js              # Express app
│   └── server.js           # Startup
├── postman/
└── render.yaml
```

## ⚙️ Local Setup

You need Node.js 22.12 or newer, a MongoDB database, a Groq API key, and a Gmail [App Password](https://support.google.com/accounts/answer/185833) or a Brevo API key.

```bash
git clone https://github.com/avishitripathi/NextMail-AI.git
cd NextMail-AI
npm run install-all
cp server/.env.example server/.env   # then fill in your values
npm run dev
```

* **Frontend:** http://localhost:5173
* **Backend:** http://localhost:3000 (check http://localhost:3000/api/health)

To run them separately: `npm run dev` inside `server/`, and `npm run dev` inside `client/nextmail-ai/`. The frontend needs no `.env` locally: Vite forwards `/api` to port 3000.

## 🔑 Environment Variables

### Backend (`server/.env`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | Database connection string (`MONGO_URI` also works) |
| `JWT_SECRET` | Yes | Signs sessions; at least 32 characters in production |
| `GROQ_API_KEY` | For generation | Groq key, used only on the server |
| `CLIENT_URL` | Production | Allowed frontend URL(s), comma separated |
| `NODE_ENV` | Production | `production` enables secure cookies |
| `PORT` | No | Set by Render; defaults to 3000 |
| `BREVO_API_KEY`, `EMAIL_FROM` | One email option | Brevo HTTPS email; sender must be verified |
| `EMAIL_USER`, `EMAIL_PASS` | One email option | Gmail address and App Password |
| `COOKIE_SAMESITE` | No | `lax` (default), `strict` or `none` |
| `TRUST_PROXY` | No | Proxy hops in front of the app; default 1 in production |

### Frontend (Vercel)

| Variable | Required | Purpose |
| --- | --- | --- |
| `API_ORIGIN` | Recommended | Render URL that `/api` is forwarded to (read at build time) |
| `VITE_API_BASE_URL` | No | Call the backend directly instead; also set `COOKIE_SAMESITE=none` |

## 🔐 Authentication Workflow

1. **Sign up.** The input is validated, the password hashed with bcrypt and a 6-digit code emailed.
2. **Verify.** A correct code marks the account verified and sets the session cookie.
3. **Log in.** Email and password are checked; a 24-hour cookie is set.
4. **Refresh.** The app calls `GET /api/auth/me` to find out who is logged in.
5. **Log out.** The cookie is cleared and every earlier token for that account is revoked (all devices).

## 📡 API Endpoints

| Method | Path | Login | Body | Purpose |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | No | | Server and database status |
| POST | `/api/auth/register` | No | `username`, `email`, `password` | Create account, send code |
| POST | `/api/auth/verify-otp` | No | `email`, `otp` | Verify and sign in |
| POST | `/api/auth/resend-otp` | No | `email` | New code (once a minute) |
| POST | `/api/auth/login` | No | `email`, `password` | Sign in |
| POST | `/api/auth/logout` | No | | Sign out |
| GET | `/api/auth/me` | Yes | | Current user |
| POST | `/api/ai/generate-email` | Yes | `prompt` (max 2000) | Generate and save |
| GET | `/api/ai/history` | Yes | | Your latest 50 results |

Errors are JSON with a `message` field.

## ✅ Testing

```bash
npm test                               # API and React tests
cd client/nextmail-ai && npm run lint && npm run build
```

API tests start a temporary MongoDB (downloaded on the first run). Groq and email are replaced by stubs, so no keys or network calls are needed. To use an installed `mongod`, set `MONGOMS_SYSTEM_BINARY` to its path.

## ☁️ Deployment

### 1. MongoDB Atlas
1. Create a cluster and a database user with a strong password.
2. Under **Network Access**, allow your Render service's outbound IP addresses (shown in Render under *Connect → Outbound*). `0.0.0.0/0` also works but allows connections from anywhere.
3. Copy the connection string and add a database name, for example `/nextmail-ai`.

### 2. Email (Brevo)
Render's free web services block SMTP ports, so Gmail SMTP does not work there. Create a Brevo account, verify a sender address and create an API key.

### 3. Backend on Render
1. **New → Blueprint** and select this repository (it reads `render.yaml`). Or create a Web Service with root directory `server`, build command `npm ci --omit=dev`, start command `npm start` and health check path `/api/health`.
2. Set `MONGODB_URI`, `GROQ_API_KEY`, `BREVO_API_KEY`, `EMAIL_FROM`, `JWT_SECRET` (generated by the Blueprint) and `NODE_ENV=production`.
3. Set `CLIENT_URL` to your Vercel URL. If you do not know it yet, enter `http://localhost:5173` and change it after step 4.
4. Deploy and open `https://<your-service>.onrender.com/api/health`.

### 4. Frontend on Vercel
1. Import the repository and set **Root Directory** to `client/nextmail-ai`.
2. Add `API_ORIGIN` = your Render URL.
3. Deploy, then put the Vercel URL (no trailing slash) into `CLIENT_URL` on Render and redeploy the backend.

### 5. Check the live site
1. In a private window, open your Vercel **production** URL. The dashboard should appear with no login page. (Preview URLs can ask for a Vercel login when Deployment Protection is on.)
2. Open `<your-vercel-url>/api/health`; it should report `ok`. This confirms the `/api` rewrite.
3. Click **Generate Email** as a visitor; you should be asked to sign up.
4. Sign up, enter the emailed code, generate an email, refresh, check History, log out.

 Free Render services sleep when idle, so the first request can take about a minute.

## 🛡️ Security Considerations

* Passwords and codes are never stored in plain text or returned by the API.
* Cookies are `HttpOnly`, `Secure` in production and `SameSite=Lax`.
* Cross-site state-changing requests are rejected by an `Origin` check.
* Zod validation blocks malformed input and MongoDB operator injection.
* Rate limits cover authentication (by IP, and by account for login) and generation (by user).
* Server errors are logged; clients receive generic messages.

**Known limitations**
* No password reset yet.
* Rate limit counters live in memory, so they reset on restart and are not shared between instances.
* Sign-up reveals whether an email is already registered.
* `TRUST_PROXY` should be checked on the live host; if it is too low, visitors can share one IP limit.
* The AI prompt assumes the candidate has 2+ years of experience; review generated text before sending.

## 👨‍💻 Author

**Avishi Tripathi** · [@avishitripathi](https://github.com/avishitripathi)

## 📄 License

This project is intended for educational and portfolio purposes.

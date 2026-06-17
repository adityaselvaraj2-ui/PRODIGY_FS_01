# PRODIGY_FS_01 — Secure User Authentication System

Full-stack user authentication built for the **Prodigy Infotech Full-Stack Internship (Track FS, Task 01)**.

- **Backend:** Node.js + Express + custom auth router + Supabase (data layer) + manual JWT sessions
- **Frontend:** React + TypeScript + Vite + Context API + Axios + React Router
- **Database:** Supabase (Postgres). Built-in client auth is intentionally bypassed — the backend hashes passwords with `bcryptjs` and issues/verifies its own JWTs.

```
PRODIGY_FS_01/
├── backend/        Express API (register, login, JWT-protected routes)
│   ├── config/supabaseClient.js
│   ├── middleware/authMiddleware.js
│   ├── routes/auth.js
│   ├── routes/protected.js
│   ├── db/schema.sql
│   ├── server.js
│   └── .env.example
└── frontend/       React + TypeScript SPA
    ├── src/api/axios.ts
    ├── src/context/AuthContext.tsx
    ├── src/components/{Login,Register,ProtectedRoute,Dashboard}.tsx
    ├── src/App.tsx
    └── .env.example
```

---

## 1. Local setup

### Prerequisites
- Node.js 18+ and npm
- A free [Supabase](https://supabase.com) project

### Database
1. Open your Supabase project → **SQL Editor** → **New query**.
2. Paste and run the contents of [`backend/db/schema.sql`](backend/db/schema.sql). This creates the `users` table.

### Backend
```bash
cd backend
cp .env.example .env        # then fill in the values
npm install
npm run dev                 # starts on http://localhost:5000 with nodemon
```
`.env` values:
| Variable            | Description                                                        |
|---------------------|--------------------------------------------------------------------|
| `PORT`              | Port for the API (default `5000`).                                  |
| `FRONTEND_URL`      | Allowed CORS origin(s). Comma-separate multiple. e.g. `http://localhost:5173` |
| `SUPABASE_URL`      | Supabase project URL.                                               |
| `SUPABASE_ANON_KEY` | Supabase anon key (or use the service-role key — see schema notes). |
| `JWT_SECRET`        | Long random string used to sign JWTs.                              |

Generate a strong secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Frontend
```bash
cd frontend
cp .env.example .env        # set VITE_API_URL (default http://localhost:5000/api)
npm install
npm run dev                 # starts on http://localhost:5173
```

---

## 2. API reference

| Method | Route               | Auth        | Body                          | Description                          |
|--------|---------------------|-------------|-------------------------------|--------------------------------------|
| GET    | `/api/health`       | none        | —                             | Health check.                        |
| POST   | `/api/auth/register`| none        | `{ name, email, password }`   | Creates a user, returns JWT + user.  |
| POST   | `/api/auth/login`   | none        | `{ email, password }`         | Verifies password, returns JWT.      |
| GET    | `/api/profile`      | **Bearer**  | —                             | Returns protected mock data.         |

JWTs expire after **1 hour** and must be sent as `Authorization: Bearer <token>`.

---

## 3. One-shot GitHub initialization (Step 1)

> Run this from the directory that **contains** `PRODIGY_FS_01/` (i.e. its parent),
> or from inside it — the script detects both. It creates a **public** repo named
> exactly `PRODIGY_FS_01`, commits, and pushes to `main`.

### Option A — GitHub CLI (recommended)
```bash
# Requires: gh (https://cli.github.com) authenticated via `gh auth login`
bash scripts/init_github.sh
```

### Option B — curl + Personal Access Token (no gh)
```bash
export GITHUB_USERNAME="your-username"
export GITHUB_TOKEN="ghp_xxx"   # a PAT with 'repo' scope
bash scripts/init_github.sh
```

The script [`scripts/init_github.sh`](scripts/init_github.sh) is interactive and
will prompt for anything it cannot detect.

---

## 4. Deployment cheatsheet (Step 4)

### Frontend → Vercel (root directory = `frontend`)
1. **New Project** → import the `PRODIGY_FS_01` repo.
2. **Root Directory:** click *Edit* and select **`frontend`**. (This is the key step — it tells Vercel to build the subfolder, not the repo root.)
3. **Framework Preset:** Vite (auto-detected). Build = `npm run build`, Output = `dist`.
4. **Environment Variables:** add `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`.
5. Deploy. Note the resulting domain, e.g. `https://prodigy-fs-01.vercel.app`.

A [`frontend/vercel.json`](frontend/vercel.json) is included so client-side routes
(`/login`, `/dashboard`) resolve correctly on refresh (SPA rewrite to `index.html`).

### Backend → Render (root directory = `backend`)
1. **New** → **Web Service** → connect the `PRODIGY_FS_01` repo.
2. **Root Directory:** `backend`.
3. **Build Command:** `npm install`  ·  **Start Command:** `npm start`
4. **Environment Variables:**
   - `FRONTEND_URL` = your Vercel domain (e.g. `https://prodigy-fs-01.vercel.app`)
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`
   - `JWT_SECRET` = a long random string
   - *(Render injects `PORT` automatically — the server reads `process.env.PORT`.)*
5. Deploy. Note the URL, e.g. `https://prodigy-fs-01-backend.onrender.com`.

A [`backend/render.yaml`](backend/render.yaml) Blueprint is included as an alternative
to manual configuration.

### Avoiding CORS blocks in production
- The backend allow-lists origins from `FRONTEND_URL` (comma-separated list supported).
  Set it to your **exact** Vercel domain — **no trailing slash**.
- After the first Vercel deploy, copy the real domain into Render's `FRONTEND_URL`
  and redeploy the backend so the origin matches.
- Point the frontend's `VITE_API_URL` at the Render URL **including the `/api` suffix**.
- Vercel preview deployments use changing subdomains; to allow them, add each preview
  origin to `FRONTEND_URL` (comma-separated) or use your production alias for demos.

---

## Security notes
- Passwords hashed with `bcryptjs` (salt work factor **10**); plaintext is never stored.
- JWTs signed with `JWT_SECRET`, 1-hour expiry; expiry handled gracefully (401 + `TOKEN_EXPIRED`).
- Login returns an identical error for unknown email vs. wrong password (no user enumeration).
- `.env` files are git-ignored; only `.env.example` is committed.

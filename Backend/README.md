# KCYatra — Backend (FastAPI)

REST API for the Krishna Conscious Yatra booking site: users, passengers, yatras, registrations, OTP login (Fast2SMS), payments (Razorpay) and the admin panel.

**Stack:** Python 3.12+, FastAPI, async SQLAlchemy + asyncpg, PostgreSQL.

> The Frontend lives in `../Frontend` — see its README. The backend must be running for the frontend to work.

---

## 1. Prerequisites

Install these first:

| Tool | Version | Notes |
|------|---------|-------|
| Git | any | |
| Python | **3.12 or 3.13** (server and CI use 3.12; 3.13 also works) | Tick "Add Python to PATH" on Windows. Avoid 3.11 or older. |
| PostgreSQL | 14 or newer (16 recommended) | Also install pgAdmin (optional, handy for viewing data) |

---

## 2. Clone the repository

```bash
git clone https://github.com/RaunakSinghBisht/KCYatra.git
cd KCYatra/Backend
```

All commands below are run from the `Backend` folder.

---

## 3. Create the database

The app creates the **tables** itself on startup, but you must create the empty **database** and a user first.

Open pgAdmin's Query Tool (or `psql`) and run:

```sql
CREATE USER kcy_user WITH PASSWORD 'choose-a-password';
CREATE DATABASE kcyatra_db OWNER kcy_user;
```

(You may also just use the default `postgres` user — whatever you pick must match `DATABASE_URL` in step 5.)

---

## 4. Create a virtual environment and install packages

**Windows (PowerShell / cmd):**

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

**macOS / Linux:**

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

You should see `(.venv)` at the start of your terminal line. Activate it again every time you open a new terminal.

---

## 5. Create the `.env` file

**Ask for .env from Developer**

`.env` holds secrets, so it is **not in Git** — that is the #1 reason a fresh clone fails to start. Create a file named exactly `.env` inside the `Backend` folder (next to `requirements.txt`) and paste this:

```env
# ─── Database ────────────────────────────────────────────
# postgresql+asyncpg://<user>:<password>@<host>:<port>/<database>
DATABASE_URL=postgresql+asyncpg://kcy_user:choose-a-password@localhost:5432/kcyatra_db

# ─── Security ────────────────────────────────────────────
# Any long random string for local work. Generate one with:
#   python -c "import secrets; print(secrets.token_urlsafe(48))"
SECRET_KEY=paste-a-long-random-string-here

# ─── Login sessions (JWT) ────────────────────────────────
ACCESS_TOKEN_EXPIRE_MINUTES=20
REFRESH_TOKEN_EXPIRE_DAYS_USER=7
REFRESH_TOKEN_EXPIRE_DAYS_ADMIN=1
REFRESH_REUSE_GRACE_SECONDS=30

# ─── Environment ─────────────────────────────────────────
# Keep "development" locally (it lets localhost origins through CORS).
ENV=development
DEBUG=true

# ─── Admin panel login ───────────────────────────────────
# Pick anything for local use. If left empty, admin login is disabled.
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=choose-an-admin-password

# ─── OTP / SMS ───────────────────────────────────────────
# true = no real SMS is sent and the OTP is always 123456 (use this locally!)
OTP_BYPASS_ENABLED=true
OTP_TTL_SECONDS=300

# ─── Fast2SMS (only needed when OTP_BYPASS_ENABLED=false) ─
FAST2SMS_API_KEY=
FAST2SMS_SENDER_ID=
FAST2SMS_OTP_TEMPLATE_ID=
FAST2SMS_PAYMENT_TEMPLATE_ID=

# ─── Razorpay (only needed to test payments) ─────────────
# Use TEST keys (rzp_test_...) from the Razorpay dashboard, never the live keys.
RAZORPAY_API_KEY=
RAZORPAY_API_SECRET=
RAZORPAY_WEBHOOK_SECRET=

# ─── Image storage (defaults are fine, leave as is) ──────
YATRA_IMAGE_DIR=../Frontend/public/yatras
YATRA_IMAGE_URL_PREFIX=/yatras/
CAROUSEL_IMAGE_DIR=../Frontend/public/carousel
```

Notes:

- **Never commit `.env`** and never share it in public chats. It is already in `.gitignore`.
- For local work you only really need `DATABASE_URL`, `SECRET_KEY`, `ADMIN_EMAIL`/`ADMIN_PASSWORD` and `OTP_BYPASS_ENABLED=true`. The Fast2SMS and Razorpay values can stay empty — SMS and online payment just won't work.
- **Do not copy the production `.env`** (live Razorpay keys, real SMS key). If you need real keys, ask the project owner for **test** keys.
- If the password in `DATABASE_URL` contains special characters (`@`, `:`, `/`, `#`), URL-encode them (`@` → `%40`).

---

## 6. Run the server

Make sure you are inside the `Backend` folder with the virtual environment active:

```bash
uvicorn app.main:app --reload --port 8000
```

On the first start the tables are created automatically. You should see `Application startup complete`.

Check it works:

- API docs: <http://localhost:8000/docs>
- The frontend expects the API at `http://localhost:8000` (port **8000**).

---

## 7. Everyday use

- Stop the server: `Ctrl + C`.
- Start again: activate `.venv`, then run the `uvicorn` command from step 6.
- Admin panel login: open the frontend at `/admin224151/login` and use `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your `.env`.
- Customer login locally: enter any phone number; with `OTP_BYPASS_ENABLED=true` the OTP is **123456**.
- A new, empty database has no yatras. Create one in the admin panel (set its status to **Open** so it can be booked).

---

## 8. Changing the database structure (important)

The app only runs `create_all` on startup, which creates **missing tables but never changes existing ones**. If a pull brings a model with a **new column** and your local DB was created earlier, you will get errors like `column ... does not exist` / "Failed to load ...". Fix it by adding the column manually, e.g.:

```sql
ALTER TABLE yatras ADD COLUMN IF NOT EXISTS cash_online_percent INTEGER NOT NULL DEFAULT 20;
ALTER TABLE yatras ADD COLUMN IF NOT EXISTS hotel_packages_desc VARCHAR(1000);
ALTER TABLE yatras ADD COLUMN IF NOT EXISTS travel_packages_desc VARCHAR(1000);
```

Easiest alternative for a throw-away local DB: drop and recreate `kcyatra_db`, then restart the server and the tables are rebuilt from scratch.

The same `ALTER TABLE` must also be run on the live (VPS) database before deploying a change that adds a column — ask the project owner.

---

## 9. Troubleshooting

| Problem | Cause / fix |
|---------|-------------|
| `ModuleNotFoundError: No module named 'app'` | You ran `uvicorn` from the wrong folder. `cd` into `Backend` first. |
| `'uvicorn' is not recognized` | The virtual environment isn't active. Run `.venv\Scripts\activate` (Windows) / `source .venv/bin/activate`. |
| `password authentication failed for user ...` | Wrong user/password in `DATABASE_URL`, or the user wasn't created (step 3). |
| `database "kcyatra_db" does not exist` | Run the `CREATE DATABASE` command from step 3. |
| `Connection refused` / cannot connect to port 5432 | PostgreSQL isn't running. Start the PostgreSQL service. |
| App exits with "Set a unique SECRET_KEY…" | `ENV` is set to `production`. Use `ENV=development` locally. |
| Admin login always fails | `ADMIN_EMAIL` / `ADMIN_PASSWORD` are empty or differ from what you typed. Restart the server after editing `.env`. |
| Frontend shows CORS / network errors | Backend isn't running on port 8000, or `ENV` isn't `development`. |
| `.env` changes have no effect | Restart `uvicorn` — settings are read once at startup. |

---

## 10. How to deploy?

Deployment is **version-tag based**. Pushing code to GitHub does **not** change the live site — only pushing a **tag that starts with `v`** (for example `v2.1.4`) does. (This applies to the whole repo, Backend and Frontend together.)

### Push **without** a version tag vs **with** a version tag

| | `git push` (no tag) | `git push origin v2.1.4` (version tag) |
|---|---|---|
| What happens | Code is saved on GitHub (the `main` branch). | Code is saved **and** the deploy pipeline starts. |
| Live website | **Unchanged** — users see the old version. | **Updated** to the tagged commit. |
| Server restart | No | Yes, backend and frontend services restart. |
| Safe for work-in-progress? | Yes — push as often as you like. | No — only tag code you want users to see. |

### Steps to release

Run these from the repository root, on the `main` branch, after testing locally:

```bash
# 1. Save your work and send it to GitHub (this alone does NOT deploy)
git add .
git commit -m "Describe what changed"
git push origin main

# 2. Check the latest existing version, then choose the next number
git tag --sort=-v:refname | head -5

# 3. Create the version tag on your latest commit and push it  → this DEPLOYS
git tag v2.1.4
git push origin v2.1.4
```

Rules for tags:

- The name **must start with a lowercase `v`**: `v2.1.4` ✅ — `2.1.4` ❌ (nothing deploys, and you'd need to delete that tag).
- Use a **new** number every time. Increase the last number for small changes (`v2.1.3` → `v2.1.4`), the middle one for bigger features.
- **Push `main` first**, then the tag. The tag must point at a commit that exists on GitHub.

Watch progress in the repo's **Actions** tab on GitHub (workflow "Deploy"). A normal run takes a few minutes.

### What happens after you push a tag

1. **Check job (GitHub):** installs the backend packages, imports the app, installs frontend packages and builds the frontend. If any of this fails, **nothing is deployed** and the live site stays as it was.
2. **Deploy job (GitHub → VPS over SSH):** runs `deploy/deploy.sh` on the server, which
   - fetches the tag and fast-forwards the server's code to it,
   - installs backend packages, installs frontend packages and builds the frontend (the old site keeps running meanwhile),
   - restarts the backend, waits until it answers, then restarts the frontend and waits for it.
3. **Automatic rollback:** if any step fails, the server goes back to the previous version and rebuilds it, and the Actions run is marked failed. If even the rollback fails, check the services by hand.
4. Only one deploy runs at a time; a second tag waits for the first.

### What is NOT automated (do by hand on the VPS)

- **Database column changes** — new *tables* are created automatically, but new *columns* on existing tables are not. Run the `ALTER TABLE` SQL on the live database **before** tagging a release that adds a column (see section 8), otherwise the live site will throw errors.
- **Changes to the server's `.env` files** (new settings, keys). Edit them on the VPS, then restart the backend.
- **Nginx changes.**

### Fixing common deploy mistakes

```bash
# Tagged without the "v" (e.g. "2.1.4") — delete it locally and on GitHub
git tag -d 2.1.4
git push origin --delete 2.1.4

# Tagged the wrong commit, or deploy failed and you've fixed it —
# commit the fix, push main, then use a NEW tag (v2.1.5). Don't reuse a deployed tag.
```

To go back to an older version, tag a new commit that reverts the change (`git revert <commit>` → push → new `v` tag).

> Only the project owner / team members with access to GitHub can push tags. The VPS login details and deploy secrets are stored in GitHub (Settings → Secrets) — never put them in the repo.

---

## Project layout

```
Backend/
├── app/
│   ├── main.py        # app entry, CORS, routers
│   ├── core/          # settings (config.py), database, security
│   ├── models/        # SQLAlchemy tables
│   ├── schemas/       # Pydantic request/response models
│   ├── crud/          # database operations
│   └── routers/       # API endpoints (yatra, payment, otp, admin, ...)
├── requirements.txt
├── Dockerfile
└── .env               # YOU create this (not in Git)
```

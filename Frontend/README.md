# KCYatra — Frontend (TanStack Start + React)

Website for the Krishna Conscious Yatra: browsing yatras, booking passengers, payments, and the admin panel.

**Stack:** TypeScript, React, TanStack Start / Router, Tailwind CSS, shadcn/ui (Radix), Vite.

> The frontend needs the **Backend API** to be running. Set up the Backend first — see `../Backend/README.md`.

---

## 1. Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Git | any | |
| Node.js | **22.12 or newer** (22 LTS recommended; the server and CI use 22) | <https://nodejs.org> — includes `npm`. Node 20 or older will NOT work. |

Check with `node -v` and `npm -v`.

---

## 2. Clone the repository

```bash
git clone https://github.com/RaunakSinghBisht/KCYatra.git
cd KCYatra/Frontend
```

(Skip this if you already cloned the repo while setting up the Backend.)

All commands below are run from the `Frontend` folder.

---

## 3. Install dependencies

```bash
npm install
```

This creates the `node_modules` folder (it is not in Git). Re-run it after pulling changes that modify `package.json`.

---

## 4. Environment file

The frontend only needs **one** variable: where the backend API lives.

The file `Frontend/.env` is already in the repository and points to the local backend:

```env
VITE_API_BASE_URL=http://localhost:8000
```

- If your `.env` is missing or you changed it, create it with the line above.
- Keep the backend on port **8000**, or change this URL to match.
- `.env.production` is used only for the live site build — **do not edit it** for local work.
- Restart the dev server after changing any `.env` value.

No secrets (Razorpay secret, SMS keys, etc.) are needed here — those live only in the Backend `.env`.

---

## 5. Run the dev server

1. Start the **Backend** first (`uvicorn app.main:app --reload --port 8000` from the `Backend` folder).
2. Then, in a second terminal in `Frontend`:

```bash
npm run dev
```

Open <http://localhost:5173>.

---

## 6. Logging in locally

- **Customer side:** enter any phone number. With `OTP_BYPASS_ENABLED=true` in the Backend `.env`, the OTP is **123456**.
- **Admin panel:** go to <http://localhost:5173/admin224151/login> and use the `ADMIN_EMAIL` / `ADMIN_PASSWORD` values from the Backend `.env`.
- A fresh database has no yatras. In the admin panel go to **Yatras**, create one and set its status to **Open** — customers can only book **Open** yatras (*Draft* is hidden, *Upcoming* shows "Coming Soon...", *Closed* can't be booked).

---

## 7. Useful commands

| Command | What it does |
|---------|--------------|
| `npm run dev` | Start the dev server with hot reload (port 5173) |
| `npm run build` | Production build (also a quick way to catch build errors) |
| `npm run lint` | Run ESLint |
| `npm run format` | Format code with Prettier |
| `npx tsc --noEmit` | Type-check the whole project |

Note: `npx tsc --noEmit` currently reports some old `TS4111 ... comes from an index signature` errors in a few files — those are known and harmless. Just make sure your own changes don't add new ones.

---

## 8. Troubleshooting

| Problem | Cause / fix |
|---------|-------------|
| `'vite' is not recognized` / missing modules | You skipped `npm install` (step 3). |
| Page loads but data never appears / "Failed to load ..." / network errors | Backend isn't running, or isn't on port 8000, or `VITE_API_BASE_URL` is wrong. Open <http://localhost:8000/docs> to check. |
| "Failed to load registrations" after pulling new code | Your local database is missing a new column — see "Changing the database structure" in `../Backend/README.md`. |
| CORS error in the browser console | Backend `.env` must have `ENV=development`; restart the backend. |
| `Port 5173 is already in use` | Another dev server is running. Close it, or stop the old terminal. |
| Uploaded yatra / carousel images don't show | The backend saves them into `Frontend/public/yatras` and `Frontend/public/carousel`; make sure those folders exist and the backend `.env` image paths weren't changed. |
| Old UI after pulling | Stop the server, run `npm install`, then `npm run dev` again. |

---

## Project layout

```
Frontend/
├── src/
│   ├── routes/        # one file per page (file-based routing, e.g. book.$id.tsx)
│   ├── components/    # shared UI + shadcn components (components/ui)
│   ├── features/admin # admin panel components and helpers
│   └── lib/           # api helpers, auth client, site settings
├── public/            # static files (yatra & carousel images are saved here)
├── .env               # API URL for local dev
└── .env.production    # API URL for the live build
```

## Deployment

Live deployment is automatic: pushing a git tag that starts with `v` (for example `v2.1.4`) triggers the GitHub Actions workflow, which builds and restarts the site on the server. Don't deploy manually — ask the project owner.

# SkillSwap

SkillSwap is a beginner-friendly MERN web app where students teach each other skills for free. MongoDB stores student accounts and swaps; SQLite stores the skill catalog.

## What is included

- Student registration and login with bcrypt password hashing and JWTs
- Skill profiles, reciprocal matching, swap requests, Google Meet links, and reviews
- PDF notes (up to 5 MB) with private download access
- Admin tools for managing students and swap posts, importing skill CSVs, and viewing MongoDB statistics
- Gemini-generated, ordered skill roadmaps
- Responsive React pages built with Vite, React Router, Axios, and plain CSS

## Requirements

- Node.js 22.12 or newer
- MongoDB Atlas database and a MongoDB connection string
- A Gemini API key to use the AI roadmap (optional)

## Start the backend

Open a terminal in `server` and run:

```powershell
npm install
Copy-Item .env.example .env
```

Edit `server/.env` on your computer. Set `MONGO_URI` to your Atlas connection string and set `JWT_SECRET` to a random secret of at least 32 characters. To use roadmaps, set `GEMINI_API_KEY` too. Keep this file private; `.env` files are ignored by Git.
`CLIENT_ORIGIN` can be a comma-separated list of frontend origins; it defaults to both local Vite addresses shown above.

Start the API:

```powershell
npm run dev
```

The API listens on `http://localhost:5000`. It initializes and seeds the SQLite skill catalog, connects to MongoDB, and only then starts accepting requests.

## Start the frontend

Open a second terminal in `client` and run:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL printed in the terminal (usually `http://localhost:5173`). `VITE_API_URL` defaults to `http://localhost:5000/api`.

## First admin account

Public registration deliberately creates students only. To promote a trusted account, register it first, then update that user's `role` to `admin` in the MongoDB Atlas `users` collection. Leave `isActive` set to `true`. Sign out and back in; protected requests load the current role from MongoDB. Do not add a public admin-registration flow.

## Main API routes

All responses use `{ "success": true|false, "message": "...", "data": ... }`.

| Route | Purpose |
| --- | --- |
| `POST /api/auth/register` | Register a student |
| `POST /api/auth/login` | Log in and get a bearer token |
| `GET /api/auth/me` | Get the signed-in account |
| `GET /api/skills?q=&categoryId=&sort=` | Search and filter catalog |
| `GET /api/skills/matches?q=&skillId=&sort=` | Find reciprocal matches |
| `GET/PUT /api/users/me` | Read or update your profile |
| `POST/GET /api/swaps` | Send or list swap requests |
| `PATCH /api/swaps/:id` | Accept, reject, complete, or add a Meet link |
| `POST /api/swaps/:id/reviews` | Review a completed swap |
| `GET/POST /api/notes` | List or upload PDF notes |
| `GET /api/notes/:id/download` | Download a note you own |
| `POST /api/skills/import/csv` | Admin import; send raw CSV as `text/csv` |
| `GET /api/admin/stats` | Admin statistics using the native MongoDB driver |
| `POST /api/roadmaps` | Create an AI skill roadmap |

For private endpoints, set `Authorization: Bearer <token>`. PDF uploads use the raw PDF body with `Content-Type: application/pdf` and a `title` query parameter. CSV imports use the `category,skill` header; see [server/data/skills.csv](./server/data/skills.csv).

## Beginner notes

- SQLite uses parameterized SQL queries and a category/skill `JOIN` in `server/config/sqlite.js`.
- PDF uploads are streamed through a PDF-signature check and a byte counter before saving. CSV import uses a streaming parser and writes rows in a SQLite transaction.
- `server/utils/logError.js` uses `fs/promises` for error logs. `server/examples/fsExamples.js` shows synchronous and callback-style file reads.
- The React app keeps the JWT in browser local storage. For a real public deployment, use HTTPS and consider secure, httpOnly cookies.
- Uploaded PDFs and error logs are local files and are intentionally excluded from Git.

# SkillSwap — Peer-to-Peer Student Skill Exchange Platform

SkillSwap is a beginner-friendly, full-stack MERN web application where college students teach and learn skills from each other for free. It combines **MongoDB Atlas** (via **Mongoose** and the **native MongoDB driver**) with **SQLite** (via **`sqlite3`**), **Node.js Streams & Buffers**, **Multer PDF uploads**, and **Google Gemini AI** learning roadmaps.

---

## Architecture Overview

1. **Presentation Layer (`client/`)**: React 19 (Vite), React Router DOM, Axios, Lucide React icons, and plain CSS3 with CSS variables.
2. **Application Layer (`server/`)**: Node.js + Express.js REST APIs, JWT & bcrypt authentication, custom middleware (`logger`, `verifyToken`, `allowRoles`, `validateAuth`, `rateLimit`, `errorHandler`), Node.js `fs` / `fs/promises`, Streams (`Readable`, `Writable`, `Transform`, `PassThrough`, `pipeline`), and backend-only Gemini AI calls.
3. **Database Layer**:
   - **MongoDB Atlas (Primary)**:
     - **Mongoose** (`server/config/mongo.js`) for `User`, `SwapRequest`, `Review`, and `Note`.
     - **Native `mongodb` Driver** (`server/config/nativeMongo.js`) for `GET /api/admin/stats` aggregations.
   - **SQLite** (`server/config/sqlite.js`): Relational `categories` and `skills` tables with `PRIMARY KEY`, `FOREIGN KEY` (`PRAGMA foreign_keys = ON`), `UNIQUE`, `NOT NULL`, `CHECK` constraints, `INNER JOIN` queries, and transactions.

---

## Folder Structure

- `client/` — React + Vite frontend (`components/`, `context/`, `pages/public|student|admin/`, `routes/`, `services/`, `styles/`)
- `server/`
  - `config/` — `mongo.js`, `sqlite.js`, `nativeMongo.js`
  - `models/` — `User.js`, `SwapRequest.js`, `Review.js`, `Note.js`
  - `controllers/` — Request handlers for auth, skills/categories, users/profiles, swaps, reviews, notes, csv, admin, and AI roadmaps
  - `routes/` — Modular Express routers
  - `middleware/` — `logger.js`, `auth.js`, `validateAuth.js`, `upload.js`, `rateLimit.js`, `cors.js`, `errorHandler.js`
  - `services/` — `matchingService.js`, `geminiService.js`
  - `scripts/` — `seedSkills.js`, `seedAdmin.js`
  - `utils/` — `logError.js`, `fsExamples.js`
  - `data/` — `skills.csv` (CSV import sample), `app-info.txt` (callback `fs` demo)
- `postman/` — Complete Postman collection & local environment JSON

---

## Setup Instructions

### 1. Prerequisites
- Node.js `>= 22`
- MongoDB Atlas cluster & connection string (ensure your current IP is added in **Atlas → Network Access**)
- Optional: Google Gemini API key (`GEMINI_API_KEY`) for live AI roadmaps (falls back to a clearly labeled sample roadmap if omitted)

### 2. Backend Setup (`server/`)
```powershell
cd server
npm install
Copy-Item .env.example .env
```
Edit `server/.env`:
- `MONGO_URI`: your MongoDB Atlas connection string
- `JWT_SECRET`: random string of at least 32 characters
- `ADMIN_EMAIL` & `ADMIN_PASSWORD`: initial administrator credentials (password 12–72 chars)
- `GEMINI_API_KEY` & `GEMINI_MODEL=gemini-2.5-flash` (optional)

Seed the SQLite skills and create the initial administrator:
```powershell
npm run seed:skills
npm run seed:admin
npm run dev
```
The backend runs at `http://localhost:5000`.

### 3. Frontend Setup (`client/`)
```powershell
cd client
npm install
Copy-Item .env.example .env
npm run dev
```
Open the Vite URL printed in the terminal (`http://localhost:5173`).

---

## Key Features & Backend Concepts

- **Authentication & Authorization**: `bcrypt` password hashing, `JWT` Bearer tokens (`JWT_EXPIRES_IN`), `verifyToken` active-account check, `allowRoles("student" | "admin")`, and login/AI rate limiting. Public registration creates students only.
- **Rule-Based Matching**: Computes $\text{Match Score} = \frac{100 \times \text{Total Matched Skills}}{\text{Total Relevant Desired Skills}}$ and prioritizes mutual matches.
- **Swaps, Sessions & Reviews**: Validated status transitions (`pending` → `accepted` / `rejected` / `cancelled` → dual-confirmed `completed`), Google Meet link validation, and completed-only reviews.
- **PDF Notes & Streams**: Multer `.pdf` upload (5 MB max), Buffer `%PDF-` signature validation, `fs.createReadStream` + `PassThrough` byte counter + `pipeline()` downloads, and `fs/promises` error logging (`server/logs/error.log`).
- **CSV Skill Import**: Streaming `csv-parse` + custom `Transform` stream + SQLite transaction.
- **Native MongoDB Driver Stats**: `GET /api/admin/stats` uses `MongoClient` (`countDocuments`, `aggregate`, `$match`, `$group`, `$avg`).

---

## API Overview

All JSON responses follow `{ "success": true|false, "message": "...", "data": {} }`.

| Area | Endpoints |
| --- | --- |
| Health & Info | `GET /api/health`, `GET /api/app-info` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Catalog | `GET/POST/PUT/DELETE /api/categories`, `GET/POST/PUT/DELETE /api/skills` |
| Students & Profile | `GET/PUT /api/profile`, `GET /api/students`, `GET /api/students/matches`, `GET /api/students/:id` |
| Swaps & Sessions | `POST/GET /api/swaps`, `GET /api/swaps/:id`, `PATCH /api/swaps/:id/(accept\|reject\|cancel\|session\|complete)` |
| Reviews | `POST /api/reviews`, `GET /api/reviews/student/:id` |
| Notes | `POST /api/notes/upload`, `GET /api/notes`, `GET /api/notes/:id/download`, `DELETE /api/notes/:id` |
| AI Roadmap | `POST /api/ai/roadmap` |
| Admin | `GET /api/admin/stats`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/swaps`, `GET /api/admin/notes`, `DELETE /api/admin/notes/:id`, `POST /api/admin/skills/import` |

---

## Testing

1. **Automated Unit Tests (`server/`)**:
   ```powershell
   npm test --prefix server
   ```
2. **Frontend Production Build (`client/`)**:
   ```powershell
   npm run build --prefix client
   ```
3. **Postman Testing**:
   Import `postman/SkillSwap.postman_collection.json` and `postman/SkillSwap.postman_environment.json` into Postman and run Phases 1 through 7 in order.

---

## Deployment Notes

- **Student Frontend (`client/`)**: Deploy to **Netlify** (or Vercel) using `client/netlify.toml` (`npm run build` → `dist/`). Set `VITE_API_URL` to your deployed backend URL.
- **Admin Portal (`SKILL_SWAP-_ADMIN`)**: Deployed separately from [tchitrayadav9-gif/SKILL_SWAP-_ADMIN](https://github.com/tchitrayadav9-gif/SKILL_SWAP-_ADMIN) on Netlify, pointing to the same `VITE_API_URL`.
- **Backend (`server/`)**: Deploy to a Node.js host with a **persistent disk** (such as **Railway** or **Render**) for `server/database/skills.db` and `server/uploads/notes/`, set `CLIENT_URL` to a comma-separated list of both your Student and Admin frontend URLs, and configure all secrets securely in the host's environment variables. Avoid ephemeral serverless filesystems for SQLite and local PDF storage.

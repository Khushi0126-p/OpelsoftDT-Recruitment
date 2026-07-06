# OpelsoftDT — Recruitment Workflow

Full-stack feature: recruiters create job requirements (with a JD file upload that
auto-parses PDF/DOCX into an editable text field), and the saved requirements
appear on a public job feed.

```
OpelsoftDT-Recruitment/
├── backend/                     Node.js / Express / MongoDB (Mongoose)
│   ├── src/
│   │   ├── config/db.js         MongoDB connection
│   │   ├── models/Requirement.js
│   │   ├── controllers/requirementController.js
│   │   ├── routes/requirementRoutes.js   (Multer upload config lives here)
│   │   ├── app.js               Express app + middleware
│   │   └── server.js            Entry point
│   ├── tmp/uploads/             Temp storage for JD files (auto-deleted after parsing)
│   ├── .env.example
│   └── package.json
│
└── frontend/                    Next.js (Pages Router) + Tailwind CSS
    ├── src/
    │   ├── components/RequirementForm.jsx   Recruiter form + JD upload
    │   ├── pages/
    │   │   ├── _app.js
    │   │   ├── index.js         Recruiter console (renders the form)
    │   │   └── PublicJobs.jsx   Public job feed  → served at /PublicJobs
    │   └── styles/globals.css
    ├── .env.local.example
    ├── tailwind.config.js
    ├── postcss.config.js
    └── package.json
```

## Prerequisites

- Node.js 18+
- A MongoDB instance — either local (`mongod`) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

## 1. Backend setup

```bash
cd backend
npm install
cp .env.example .env
# edit .env if your MongoDB URI or port differs from the defaults
npm run dev
```

The API starts on `http://localhost:5000`. Check `http://localhost:5000/api/health` to confirm it's running.

## 2. Frontend setup

Open a second terminal:

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

The app starts on `http://localhost:3000`.

- `/` — recruiter console with the requirement form and JD upload
- `/PublicJobs` — public-facing job feed

## How the JD upload works

1. Recruiter drops or selects a PDF/DOCX in the form.
2. The file posts to `POST /api/requirements/parse-jd` (Multer saves it temporarily to `backend/tmp/uploads`).
3. The backend extracts text with `pdf-parse` (PDF) or `mammoth` (DOCX), deletes the temp file, and returns the text.
4. The text populates the "Compiled job description" textarea — still editable before submit.
5. On submit, `POST /api/requirements` saves the full record to MongoDB.
6. `GET /api/requirements/public` powers the public feed, returning only `new`/`active`/`submitted` requirements and omitting internal-only fields (`owner`, `sourceContact`, `notes`).

## Before production

- Add auth middleware to `POST /api/requirements` and `POST /api/requirements/parse-jd` — they're currently open.
- Point `MONGODB_URI` at your production cluster and `NEXT_PUBLIC_API_URL` / `CLIENT_URL` at your deployed domains.
- The project already includes a Docker-friendly structure if you're deploying to Cloud Run — add a `Dockerfile` per service when you're ready for that step.

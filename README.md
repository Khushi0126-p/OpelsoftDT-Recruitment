# OpelsoftDT – Recruitment Workflow

A full-stack recruitment management application where recruiters can create and manage job requirements, upload Job Descriptions (JD), automatically extract text from PDF/DOCX files, publish job openings, and allow candidates to view complete job details and apply online.

---

# Features

### Recruiter Portal
- Create new job requirements
- Upload PDF/DOCX Job Descriptions
- Auto-extract JD text using AI-assisted parsing
- Edit extracted JD before publishing
- Save requirements to Supabase
- Manage job status and work type

### Public Job Portal
- View all active job openings
- Search jobs by title, client, or location
- Open a detailed Job Description page
- View complete job information
- Apply for jobs using an Apply Now form
- Upload resume while applying

---

# Tech Stack

## Frontend
- Next.js (Pages Router)
- React.js
- Tailwind CSS

## Backend
- Node.js
- Express.js

## Database
- Supabase (PostgreSQL)

## File Upload & Parsing
- Multer
- pdf-parse
- Mammoth

---

# Project Structure

```
OpelsoftDT-Recruitment/

backend/
│
├── src/
│   ├── config/
│   │      supabase.js
│   │
│   ├── controllers/
│   │      requirementController.js
│   │
│   ├── routes/
│   │      requirementRoutes.js
│   │
│   ├── app.js
│   └── server.js
│
├── tmp/
├── package.json
└── .env.example


frontend/
│
├── src/
│   ├── components/
│   │      RequirementForm.jsx
│   │
│   ├── pages/
│   │      index.js
│   │      PublicJobs.jsx
│   │      jobs/
│   │          [id].jsx
│   │
│   └── styles/
│          globals.css
│
├── package.json
└── .env.local.example
```

---

# Application Workflow

### Recruiter Workflow

1. Recruiter opens the Recruiter Console.
2. Fills in Job Requirement details.
3. Uploads a JD in PDF or DOCX format.
4. Backend extracts the text automatically.
5. Recruiter edits the extracted content if required.
6. Job is saved in Supabase.
7. Job instantly appears in the Public Job Feed.

---

### Candidate Workflow

1. Candidate opens the Public Job Feed.
2. Searches available jobs.
3. Clicks on a Job Card.
4. Views complete Job Details.
5. Clicks **Apply Now**.
6. Fills application details.
7. Uploads resume.
8. Application is submitted successfully.

---

# API Endpoints

## Requirements

| Method | Endpoint | Description |
|---------|----------|-------------|
| POST | /api/requirements | Create Job Requirement |
| GET | /api/requirements/public | Get Public Jobs |
| GET | /api/requirements/:id | Get Job Details |
| POST | /api/requirements/parse-jd | Parse JD Document |
| POST | /api/requirements/:id/apply | Submit Job Application |

---

# Environment Variables

## Backend

Create a `.env` file inside the backend folder.

```
PORT=5000

SUPABASE_URL=your_supabase_url

SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

CLIENT_URL=http://localhost:3000
```

---

## Frontend

Create `.env.local`

```
NEXT_PUBLIC_API_URL=http://localhost:5000
```

---

# Running the Project

## Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs on

```
http://localhost:5000
```

---

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on

```
http://localhost:3000
```

---

# Future Enhancements

- Recruiter Authentication
- Candidate Login
- Email Notifications
- Resume Management
- Dashboard Analytics
- Application Tracking
- Admin Panel

---

# Author

Khushi




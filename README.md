# CareerConnect — Online Job Portal

## A. Project Title and Description

**CareerConnect** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) online recruitment and job portal application built as a Web Development 3 Capstone Project. It connects **Job Seekers**, **Employers**, and **Platform Administrators** through role-based dashboards, verified employer onboarding, searchable and filterable job listings, PDF resume upload/download pipelines, and live application status tracking.

---

## B. Problem Statement

### Problem Being Solved
Traditional job boards often suffer from unverified employer listings, fragmented PDF resume handling, lack of salary transparency, and zero visibility into application status after submission.

### Target Users
1. **Job Seekers** looking for curated technical and business roles with clear compensation ranges, bookmarking, and real-time application tracking.
2. **Employers & Hiring Managers** seeking a centralized workspace to manage their company profile, publish structured openings, review candidate profiles, download PDF resumes, and update candidate stages.
3. **Platform Administrators** responsible for moderating reported job listings, approving legitimate employer accounts, and monitoring platform growth metrics.

### Real-World Use Case
A growing software or healthcare organization registers as an Employer, passes Admin approval, publishes engineering roles, and reviews incoming PDF resumes from candidates while Job Seekers filter opportunities by salary/location/experience and monitor application progress from `pending` through `shortlisted` and `accepted`.

---

## C. Solution and Technology Stack

### Project Solution
CareerConnect implements a full-stack MVC REST architecture backed by MongoDB and Mongoose, secured by JWT authentication, `bcryptjs` password hashing, and role-based Express authorization middleware.

### Key Features
- Multi-role authentication & authorization (`admin`, `employer`, `jobseeker`)
- First-run Administrator setup / claim workflow + optional environment-based admin bootstrap
- Employer verification workflow (`pending`, `approved`, `rejected`) enforced before job publishing
- Job search with keyword, location, category, job type, experience level, minimum salary filter, sorting, and pagination
- Duplicate application prevention (enforced in both Mongoose unique compound indexes and controller logic)
- PDF-only resume upload & secure authenticated streaming download via Multer and Node.js `fs`
- Interactive analytics charts powered by Recharts for Admin and Employer dashboards
- Saved jobs bookmarking, job reporting, password reset workflow, and persistent Contact Us inquiries

### Technologies, Tools, and Libraries
| Layer | Technology / Library | Purpose |
| :--- | :--- | :--- |
| Frontend | React 19, Vite, TypeScript | Component-based SPA Views and fast bundling |
| Routing | React Router DOM | Client-side public and role-protected navigation |
| Styling & Icons | Tailwind CSS v4, Lucide React | Responsive design system and accessible icons |
| HTTP & Charts | Axios, Recharts | REST API integration and dashboard analytics |
| Backend | Node.js, Express.js | REST API server, middleware chaining, static/Vite hosting |
| Database | MongoDB, Mongoose, MongoMemoryServer | Schema modeling, indexing, aggregations, and zero-config fallback |
| Security & Auth | JSON Web Token (`jsonwebtoken`), `bcryptjs`, `cors` | Stateless JWT tokens, password hashing, origin checks |
| Files & Logging | Multer, Morgan, `dotenv` | PDF resume uploads, HTTP request logging, env configuration |

---

## D. How to Run the Application

### Prerequisites
- **Node.js** v20+ (tested on Node.js v22)
- **npm** v10+
- **MongoDB Atlas** URI (optional — if `MONGODB_URI` is omitted, CareerConnect automatically starts an embedded `mongodb-memory-server` instance for instant local development)

### Installation & Setup
1. **Clone the repository**
   ```bash
   git clone https://github.com/<your-username>/careerconnect.git
   cd careerconnect
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Example `.env`:
   ```env
   MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/careerconnect
   JWT_SECRET=replace_with_a_long_random_secret_string
   ADMIN_EMAIL=admin@careerconnect.example
   ADMIN_PASSWORD=your_secure_admin_password
   DEMO_ACCOUNT_PASSWORD=your_demo_user_password
   PORT=3000
   ```
   *(If `ADMIN_EMAIL` / `ADMIN_PASSWORD` are not set in `.env`, navigate to `/login` on first launch and use the built-in **Claim First Admin Account** panel to create the first administrator securely.)*

4. **Start the full-stack development server**
   ```bash
   npm run dev
   ```
   This starts the Express REST API + Vite React frontend together on `http://localhost:3000`.

   *(Optional standalone backend server: `npx tsx backend/server.ts` on `BACKEND_PORT` `5000`.)*

5. **Build and run for production**
   ```bash
   npm run build
   npm start
   ```

### Local Application URLs
- **Web Application & API**: `http://localhost:3000`
- **API Health Check**: `http://localhost:3000/api/health`

---

## E. Actors / User Roles

1. **Admin (`admin`)**
   - Views platform KPIs, registration trends, and job posting analytics.
   - Approves or rejects Employer accounts before they can publish jobs.
   - Manages all users, inspects reported job listings, toggles job status, and removes inappropriate postings.
2. **Employer (`employer`)**
   - Registers and manages a Company Profile.
   - Posts, edits, closes, and deletes own job listings (requires Admin approval).
   - Views applicants strictly for own jobs, inspects applicant profiles, downloads PDF resumes, and updates candidate statuses (`pending`, `reviewing`, `shortlisted`, `accepted`, `rejected`).
3. **Job Seeker (`jobseeker`)**
   - Registers, completes personal profile, and uploads/manages a PDF resume.
   - Searches/filters jobs, bookmarks Saved Jobs, applies to active jobs (duplicate applications blocked), tracks status updates, and withdraws applications.

---

## F. Actor-Wise API Documentation

### 1. Authentication & Public APIs

#### `GET /api/auth/admin-status`
- **Actor**: Public
- **Purpose**: Check whether an initial Admin account has already been claimed.
- **Auth / Role**: None
- **Example Response**:
```json
{ "success": true, "adminExists": false }
```

#### `POST /api/auth/setup-admin`
- **Actor**: First-Run Setup Operator
- **Purpose**: Atomically creates and signs in the first Administrator when none exists (locks permanently once claimed).
- **Example Request Body**:
```json
{ "name": "System Admin", "email": "admin@careerconnect.local", "password": "<chosen-password>" }
```
- **Example Response**:
```json
{
  "success": true,
  "message": "Administrator account created and signed in.",
  "token": "<jwt-token>",
  "user": { "_id": "...", "name": "System Admin", "email": "admin@careerconnect.local", "role": "admin" }
}
```

#### `POST /api/auth/register`
- **Actor**: Public (Job Seeker / Employer)
- **Purpose**: Register a new Job Seeker or Employer account (optionally creating a Company Profile for Employers).
- **Example Request Body**:
```json
{
  "name": "Jordan Taylor",
  "email": "jordan@acme.example",
  "password": "<chosen-password>",
  "role": "employer",
  "location": "Austin, TX",
  "companyName": "Acme Systems",
  "industry": "Software & Cloud"
}
```
- **Example Response (`201 Created`)**:
```json
{
  "success": true,
  "message": "Employer account registered. Pending admin approval before publishing jobs.",
  "token": "<jwt-token>",
  "user": { "_id": "...", "name": "Jordan Taylor", "role": "employer", "isApproved": false }
}
```

#### `POST /api/auth/login`
- **Actor**: Admin / Employer / Job Seeker
- **Purpose**: Authenticate with email and password and issue a JWT session token.
- **Example Request Body**:
```json
{ "email": "jordan@acme.example", "password": "<password>" }
```
- **Example Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Signed in successfully.",
  "token": "<jwt-token>",
  "user": { "_id": "...", "name": "Jordan Taylor", "role": "employer" }
}
```

#### `GET /api/auth/me`
- **Actor**: Authenticated User
- **Auth / Role**: JWT (`protect`)
- **Example Response**:
```json
{ "success": true, "token": "<refreshed-jwt>", "user": { "_id": "...", "role": "jobseeker" } }
```

#### `POST /api/auth/logout`
- **Actor**: Authenticated User
- **Purpose**: Clears the HttpOnly session cookie.
- **Example Response**: `{ "success": true, "message": "Signed out successfully." }`

#### `POST /api/auth/forgot-password` & `POST /api/auth/reset-password`
- **Actor**: Public
- **Purpose**: Generates a time-limited 6-character reset verification code and resets the user password.
- **Example Reset Body**:
```json
{ "email": "jordan@acme.example", "code": "A1B2C3", "newPassword": "<new-password>" }
```

#### `POST /api/contact` & `GET /api/stats/public`
- **Actor**: Public
- **Purpose**: Persist Contact Us inquiries to MongoDB (`POST /api/contact`) and fetch live platform counts (`GET /api/stats/public`).

---

### 2. Job Seeker & User Profile APIs

#### `GET /api/users/profile` & `PUT /api/users/profile`
- **Actor**: Authenticated User (Primary: Job Seeker)
- **Auth**: JWT (`protect`)
- **Purpose**: Retrieve or update profile fields (`name`, `phone`, `headline`, `bio`, `location`, `skills`, `experienceSummary`) and upload/replace a PDF resume (`multipart/form-data` field `resume`).
- **Example Response**:
```json
{
  "success": true,
  "message": "Profile updated successfully.",
  "user": { "_id": "...", "name": "Aarav Mehta", "resumeName": "Aarav_Mehta_Resume.pdf" }
}
```

#### `GET /api/users/profile/resume`
- **Actor**: Authenticated User
- **Purpose**: Streams the user's own uploaded PDF resume from disk.

#### `POST /api/applications`
- **Actor**: Job Seeker (`authorize('jobseeker')`)
- **Purpose**: Apply to an active job with an uploaded PDF (`resume` file) or saved profile resume; blocks duplicate applications (`409 Conflict`).
- **Request (`multipart/form-data`)**: `jobId`, `coverLetter`, optional `resume` PDF file.
- **Example Response (`201 Created`)**:
```json
{ "success": true, "message": "Application submitted successfully.", "application": { "_id": "...", "status": "pending" } }
```

#### `GET /api/applications/my-applications`
- **Actor**: Job Seeker (`authorize('jobseeker')`)
- **Purpose**: List all applications submitted by the signed-in Job Seeker.

#### `DELETE /api/applications/:id`
- **Actor**: Job Seeker Owner or Admin
- **Purpose**: Withdraw an application and clean up job-specific uploaded PDF files.

#### `POST /api/saved-jobs/:jobId`, `GET /api/saved-jobs`, `DELETE /api/saved-jobs/:jobId`
- **Actor**: Job Seeker (`authorize('jobseeker')`)
- **Purpose**: Bookmark, list, and unsave job listings.

#### `POST /api/jobs/:id/report`
- **Actor**: Authenticated User
- **Purpose**: Report an inaccurate or suspicious job listing for administrator moderation.
- **Request Body**: `{ "reason": "Misleading compensation range" }`

---

### 3. Employer & Company APIs

#### `GET /api/companies`, `GET /api/companies/:id`, `GET /api/companies/employer/me`
- **Actor**: Public / Employer
- **Purpose**: Browse hiring companies with search/industry filters (`GET /api/companies`), view a single company with open roles (`GET /api/companies/:id`), or fetch the signed-in employer's company (`GET /api/companies/employer/me`).

#### `POST /api/companies`, `PUT /api/companies/:id`, `DELETE /api/companies/:id`
- **Actor**: Employer Owner or Admin
- **Purpose**: Create, edit, or delete company profiles.
- **Example Request Body**:
```json
{
  "companyName": "Veloce Cloud",
  "industry": "Cloud Infrastructure",
  "location": "San Francisco, CA",
  "companySize": "201-500 employees",
  "website": "https://velocecloud.example.com",
  "description": "Edge compute orchestration platform."
}
```

#### `POST /api/jobs`, `PUT /api/jobs/:id`, `DELETE /api/jobs/:id`, `GET /api/jobs/employer/my-jobs`
- **Actor**: Approved Employer (`requireApprovedEmployer` for `POST`) / Owner / Admin
- **Purpose**: Create, update, list own jobs with applicant counts, and delete jobs.
- **Example `POST /api/jobs` Body**:
```json
{
  "title": "Senior Full-Stack Engineer",
  "category": "Software Engineering",
  "jobType": "Full-Time",
  "experienceLevel": "Senior",
  "location": "San Francisco, CA",
  "salaryMin": 150000,
  "salaryMax": 190000,
  "description": "Architect distributed web services and React interfaces.",
  "responsibilities": ["Build Express APIs", "Design React components"],
  "requirements": ["4+ years TypeScript", "MongoDB experience"],
  "skills": ["TypeScript", "React", "Node.js", "MongoDB"]
}
```

#### `GET /api/jobs` & `GET /api/jobs/:id`
- **Actor**: Public
- **Purpose**: Search, filter (`keyword`, `location`, `category`, `jobType`, `experienceLevel`, `salaryMin`, `salaryMax`, `featured`), sort (`latest`, `salary_desc`, `salary_asc`), and paginate active jobs.

#### `GET /api/applications/employer`, `GET /api/applications/:id`, `GET /api/applications/:id/resume`, `PUT /api/applications/:id/status`
- **Actor**: Employer Owner (or Admin)
- **Purpose**: Review applicants scoped to own jobs, download candidate PDF resumes safely, and update status (`pending`, `reviewing`, `shortlisted`, `accepted`, `rejected`).
- **Example `PUT /api/applications/:id/status` Body**:
```json
{ "status": "shortlisted" }
```

---

### 4. Admin APIs

All Admin APIs require JWT authentication (`protect`) and `authorize('admin')`:
- `GET /api/admin/dashboard` — Platform KPIs, monthly registration analytics, job posting analytics, recent users/jobs.
- `GET /api/admin/users` & `GET /api/users` — List and filter all platform users.
- `GET /api/users/:id` — Inspect a user profile (also accessible to Employers for their own applicants).
- `DELETE /api/users/:id` — Remove a user account and cascade-clean associated data.
- `PUT /api/admin/users/:id/approval` — Approve or reject an Employer (`{ "approvalStatus": "approved" | "rejected" }`).
- `GET /api/admin/jobs` — List all jobs (supports `?reported=true`).
- `DELETE /api/admin/jobs/:id` — Remove any job listing and linked applications/bookmarks.
- `GET /api/admin/applications` — View all platform-wide applications.

---

## G. Database Collections

1. **`users`**: Stores all accounts (`admin`, `employer`, `jobseeker`), bcrypt-hashed passwords, profile fields, skills, resume metadata, and employer approval status.
2. **`companies`**: Stores company details linked to an employer via `employerId` (`ObjectId` ref `User`).
3. **`jobs`**: Stores job postings linked to `employerId` (`User`) and `companyId` (`Company`), indexed for text search, status, category, and salary range queries, plus embedded `reports`.
4. **`applications`**: Stores job applications referencing `jobId` (`Job`), `jobSeekerId` (`User`), and `employerId` (`User`), with a unique compound index `{ jobId: 1, jobSeekerId: 1 }` preventing duplicate applications.
5. **`savedjobs`**: Stores bookmarked jobs referencing `jobSeekerId` and `jobId` with a unique compound index.
6. **`contactmessages`**: Stores inquiries submitted via the Contact Us page.

---

## H. Project Folder Structure

```text
careerconnect/
├── backend/
│   ├── config/
│   │   └── db.ts                  # MongoDB connection + MongoMemoryServer fallback
│   ├── controllers/               # MVC Controllers (business logic)
│   │   ├── adminController.ts
│   │   ├── applicationController.ts
│   │   ├── authController.ts
│   │   ├── companyController.ts
│   │   ├── contactController.ts
│   │   ├── jobController.ts
│   │   ├── savedJobController.ts
│   │   └── userController.ts
│   ├── middleware/                # Express middleware chain
│   │   ├── authMiddleware.ts
│   │   ├── errorMiddleware.ts
│   │   ├── uploadMiddleware.ts
│   │   └── validateMiddleware.ts
│   ├── models/                    # Mongoose Schemas (Models)
│   │   ├── Application.ts
│   │   ├── Company.ts
│   │   ├── ContactMessage.ts
│   │   ├── Job.ts
│   │   ├── SavedJob.ts
│   │   └── User.ts
│   ├── routes/                    # REST Route definitions
│   ├── uploads/resumes/           # Stored PDF resumes
│   ├── utils/
│   │   ├── fileHelper.ts          # Node fs read/write/delete & path confinement
│   │   ├── jwt.ts                 # JWT token sign/verify
│   │   └── seedData.ts            # Initial companies, jobs, and sample records
│   ├── app.ts                     # Express app factory
│   └── server.ts                  # Standalone backend entrypoint
├── src/                           # React Frontend (Views)
│   ├── assets/images/             # Generated editorial assets
│   ├── components/                # Reusable UI components
│   ├── context/                   # AuthContext & ToastContext
│   ├── layouts/                   # PublicLayout & DashboardLayout
│   ├── pages/                     # Public pages & role dashboards
│   ├── routes/                    # ProtectedRoute role guard
│   ├── services/                  # Axios API client
│   ├── types/                     # TypeScript domain interfaces
│   ├── App.tsx
│   └── main.tsx
├── server.ts                      # Unified server (Express API + Vite SPA on port 3000)
├── .env.example
├── package.json
└── README.md
```

---

## I. Security Implementation

- **Password Hashing**: Passwords are salted and hashed with `bcryptjs` via Mongoose `pre('save')` hooks and excluded from default queries (`select: false`).
- **JWT & Role Authorization**: Protected routes verify signed JWT tokens (`protect`) and enforce role permissions (`authorize(...)`) plus employer approval checks (`requireApprovedEmployer`).
- **Strict Ownership Enforcement**: Employers can only modify/delete their own jobs and view/download resumes for applications targeting their own jobs; Job Seekers can only access and withdraw their own applications.
- **NoSQL Injection Prevention**: `sanitizeInputs` middleware recursively strips `$` operators and `.` keys from request bodies and queries.
- **PDF Upload & Path Traversal Protection**: Multer enforces `.pdf` extension, MIME type, 5MB limit, and `%PDF-` magic-byte verification (`hasPdfMagicBytes`), while downloads enforce `path.resolve` confinement inside `backend/uploads/resumes/`.
- **CORS & CSRF Protection**: Explicit origin validation with `credentials: true` and custom-header/origin checks on cookie-authenticated mutations.

---

## J. Screenshots Section

Add screenshots from your local deployment in this section prior to final submission:
- Home Page Hero & Featured Jobs (`/` )
- Browse Jobs with Filters (`/jobs`)
- Job Details & Apply Modal (`/jobs/:id`)
- Admin Analytics Dashboard (`/dashboard/admin`)
- Employer Applicant Management (`/dashboard/employer/applicants`)
- Job Seeker Profile & Application Tracking (`/dashboard/seeker`)

---

## K. Web Development 3 Concepts Implemented

1. **MVC Architecture**:
   - **Models**: `backend/models/*.ts` (Mongoose schemas, validation, indexes, virtual/hook logic).
   - **Views**: `src/pages/**` & `src/components/**` (React + Tailwind CSS SPA).
   - **Controllers**: `backend/controllers/*.ts` (request parsing, database orchestration, JSON/stream responses).
2. **Express Middleware Chaining (`next()`)**:
   - Implemented sequentially in `backend/app.ts` and route definitions: `cors()` -> `morgan('dev')` -> `express.json()` -> `sanitizeInputs` -> `protect` -> `authorize(...)` -> `uploadResume.single('resume')` -> `verifyUploadedPdf` -> controller -> `notFoundHandler` -> `errorHandler`.
3. **HTTP Methods**:
   - `GET` (fetch jobs, companies, profiles, analytics, PDF streams), `POST` (register, login, post jobs, apply, save, report, contact), `PUT` (update profile, company, job, application status, employer approval), `DELETE` (delete user, job, saved job, withdraw application).
4. **Node.js Modules**:
   - **Internal Modules**: `fs`, `path`, `crypto`, `url` (`backend/utils/fileHelper.ts`, `jwt.ts`, `server.ts`).
   - **External Modules**: `express`, `mongoose`, `jsonwebtoken`, `bcryptjs`, `multer`, `morgan`, `cors`, `dotenv`.
   - **Custom Modules**: `backend/utils/jwt.ts`, `backend/utils/fileHelper.ts`, `backend/middleware/*`, `backend/controllers/*`.
5. **Node.js HTTP Request–Response Lifecycle**:
   - Incoming HTTP requests traverse CORS preflight/origin verification, Morgan logging, body parsing, input sanitization, JWT verification, controller execution against MongoDB, and either JSON payload serialization or `fs.createReadStream().pipe(res)` binary PDF streaming, terminating cleanly through centralized error middleware on exceptions.
6. **File System Operations (`fs`)**:
   - **Read**: `fs.openSync` / `fs.readSync` for PDF magic-byte verification and `fs.createReadStream` for authenticated resume downloads (`backend/utils/fileHelper.ts`, `applicationController.ts`, `userController.ts`).
   - **Write**: `fs.mkdirSync`, `fs.writeFileSync`, and Multer disk storage writing uploaded resumes to `backend/uploads/resumes/`.
   - **Delete**: `fs.unlinkSync` in `deleteResumeFile()` removing replaced resumes or withdrawn application files.

---

## L. Testing Checklist

- [ ] **First-Run Admin Claim**: Visit `/login`, claim the initial Admin account (or configure `ADMIN_EMAIL`/`ADMIN_PASSWORD` in `.env`), verify redirect to `/dashboard/admin`.
- [ ] **Job Seeker Registration & Profile**: Register a Job Seeker on `/register`, upload a `.pdf` resume on `/dashboard/seeker/profile`, confirm profile completion updates and non-PDF files are rejected.
- [ ] **Employer Registration & Approval**: Register an Employer on `/register`, verify they cannot post jobs while `pending`, approve them in `/dashboard/admin/approvals`, then post a new job on `/dashboard/employer/post-job`.
- [ ] **Job Search & Filters**: Filter jobs on `/jobs` by keyword, location, category, job type, experience level, minimum salary, and pagination.
- [ ] **Apply & Duplicate Blocking**: Apply to a job on `/jobs/:id`, verify success, attempt to apply a second time and verify duplicate application is blocked (`409`).
- [ ] **Employer Applicant Review & PDF Download**: Log in as the Employer, inspect `/dashboard/employer/applicants`, download the candidate's PDF resume, and update status to `shortlisted` / `accepted`.
- [ ] **Job Seeker Tracking & Withdrawal**: Verify updated status appears in `/dashboard/seeker/applications`, test Save/Unsave jobs, and withdraw an application with confirmation modal.
- [ ] **Admin Moderation**: Report a job on `/jobs/:id`, filter reported jobs in `/dashboard/admin/jobs`, and delete the test job with confirmation dialog.

---

## M. Future Enhancements, Contribution Guidelines, and License

### Future Enhancements
- Automated email notifications (SMTP/SendGrid) for application status changes and password resets.
- Resume keyword matching and candidate-job relevance scoring.
- Multi-member employer team accounts under a single company workspace.

### Contribution Guidelines
1. Fork the repository and create a feature branch (`git checkout -b feature/your-feature`).
2. Follow TypeScript strictness and existing MVC folder conventions.
3. Verify `npm run lint` and `npm run build` pass before opening a pull request.

### Uploading the Project to GitHub
1. Initialize Git (if not already initialized) and verify `.env` and `node_modules/` are ignored by `.gitignore`:
   ```bash
   git init
   git status
   ```
2. Stage and commit all project files:
   ```bash
   git add .
   git commit -m "Initial commit: CareerConnect full-stack MERN job portal"
   ```
3. Create a new repository on GitHub, link it as `origin`, and push:
   ```bash
   git branch -M main
   git remote add origin https://github.com/<your-username>/careerconnect.git
   git push -u origin main
   ```

### License
This project is licensed under the **Apache-2.0 License** for academic and portfolio demonstration purposes.

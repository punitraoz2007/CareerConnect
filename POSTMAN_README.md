# CareerConnect — Postman API Testing Guide

This guide explains how to test all `GET`, `POST`, `PUT`, and `DELETE` REST API endpoints in **CareerConnect** using **Postman**.

---

## 1. Postman Collection Setup

### Base URLs
Create a Postman **Environment** or **Collection Variable** named `baseUrl`:
- **Local Development (`npm run dev`):** `http://localhost:3000/api`
- **Standalone Backend (`npx tsx backend/server.ts`):** `http://localhost:5000/api`
- **Preview / Deployed URL:** `https://ais-dev-phozqj3g4qlpq4tenzrdki-889866646813.asia-southeast1.run.app/api`

### Global Headers & Authentication
1. For JSON requests (`POST`, `PUT`), set header:
   - `Content-Type: application/json`
2. For protected endpoints, open the **Authorization** tab:
   - **Auth Type:** `Bearer Token`
   - **Token:** `{{token}}`
3. **Auto-Save Token Script (Recommended):**
   Add this snippet inside the **Scripts → Post-response** tab of your **Login**, **Register**, and **Setup Admin** requests so Postman automatically stores the JWT into `{{token}}`:
   ```javascript
   const data = pm.response.json();
   if (data.token) {
     pm.collectionVariables.set("token", data.token);
   }
   ```

---

## 2. Public `GET` & `POST` Endpoints (No Auth Required)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `{{baseUrl}}/health` | Verify API server health |
| `GET` | `{{baseUrl}}/stats/public` | Get active jobs, companies, and job seeker counts |
| `GET` | `{{baseUrl}}/auth/admin-status` | Check if an Admin account already exists |
| `GET` | `{{baseUrl}}/jobs` | List/filter active jobs (`keyword`, `location`, `category`, `jobType`, `experienceLevel`, `salaryMin`, `sort`, `page`, `limit`) |
| `GET` | `{{baseUrl}}/jobs/:id` | Get full details of a single job |
| `GET` | `{{baseUrl}}/companies` | List hiring companies (`search`, `industry`, `page`, `limit`) |
| `GET` | `{{baseUrl}}/companies/:id` | Get company details and its active jobs |
| `POST` | `{{baseUrl}}/contact` | Submit a Contact Us inquiry |

### Example `POST {{baseUrl}}/contact` Body (`raw` → `JSON`)
```json
{
  "name": "Alex Rivera",
  "email": "alex@example.com",
  "subject": "Employer Verification Question",
  "message": "How long does employer account approval take?"
}
```

---

## 3. Authentication Workflows (`POST` & `GET`)

### A. Claim First Admin Account (Only when `adminExists: false`)
- **Method & URL:** `POST {{baseUrl}}/auth/setup-admin`
- **Body (`raw` → `JSON`):**
```json
{
  "name": "Platform Admin",
  "email": "admin@careerconnect.local",
  "password": "AdminPassword123"
}
```

### B. Register a Job Seeker
- **Method & URL:** `POST {{baseUrl}}/auth/register`
- **Body (`raw` → `JSON`):**
```json
{
  "name": "Aarav Test",
  "email": "aarav.test@example.com",
  "password": "Password123",
  "role": "jobseeker",
  "phone": "+1 415 555 0100",
  "location": "San Francisco, CA"
}
```

### C. Register an Employer (Includes Initial Company Profile)
- **Method & URL:** `POST {{baseUrl}}/auth/register`
- **Body (`raw` → `JSON`):**
```json
{
  "name": "Jordan Taylor",
  "email": "jordan@acmesystems.example",
  "password": "Password123",
  "role": "employer",
  "location": "Austin, TX",
  "companyName": "Acme Systems",
  "industry": "Software & Cloud",
  "website": "https://acmesystems.example.com",
  "companyDescription": "Building cloud developer infrastructure."
}
```

### D. Sign In (`POST`) & Verify Session (`GET`)
- **Login:** `POST {{baseUrl}}/auth/login`
```json
{
  "email": "jordan@acmesystems.example",
  "password": "Password123"
}
```
- **Current User:** `GET {{baseUrl}}/auth/me` *(Bearer Token required)*
- **Password Reset Flow:**
  1. `POST {{baseUrl}}/auth/forgot-password` → `{ "email": "jordan@acmesystems.example" }`
  2. `POST {{baseUrl}}/auth/reset-password` → `{ "email": "jordan@acmesystems.example", "code": "<6_CHAR_CODE>", "newPassword": "NewPassword123" }`

---

## 4. Admin Endpoints (Requires Admin Bearer Token)

1. **Get Dashboard KPIs & Charts (`GET`):**
   - `GET {{baseUrl}}/admin/dashboard`
2. **List Users / Jobs / Applications (`GET`):**
   - `GET {{baseUrl}}/admin/users`
   - `GET {{baseUrl}}/admin/jobs?reported=true`
   - `GET {{baseUrl}}/admin/applications`
3. **Approve or Reject an Employer (`PUT`):**
   - `PUT {{baseUrl}}/admin/users/<employerId>/approval`
   - **Body (`raw` → `JSON`):**
   ```json
   {
     "approvalStatus": "approved"
   }
   ```
4. **Delete a User or Job (`DELETE`):**
   - `DELETE {{baseUrl}}/users/<userId>`
   - `DELETE {{baseUrl}}/admin/jobs/<jobId>`

---

## 5. Employer Endpoints (Requires Approved Employer Bearer Token)

1. **Manage Company Profile (`GET` / `POST` / `PUT` / `DELETE`):**
   - `GET {{baseUrl}}/companies/employer/me`
   - `POST {{baseUrl}}/companies` *(if not created during registration)*
   - `PUT {{baseUrl}}/companies/<companyId>`
   ```json
   {
     "companyName": "Acme Systems Inc.",
     "industry": "Cloud Infrastructure",
     "location": "Austin, TX",
     "companySize": "51-200 employees",
     "description": "Updated company overview."
   }
   ```
2. **Create a Job Listing (`POST`):**
   - `POST {{baseUrl}}/jobs`
   - **Body (`raw` → `JSON`):**
   ```json
   {
     "title": "Senior Backend Node.js Engineer",
     "category": "Software Engineering",
     "jobType": "Full-Time",
     "experienceLevel": "Senior",
     "location": "Remote",
     "salaryMin": 135000,
     "salaryMax": 175000,
     "description": "Architect scalable Express APIs and MongoDB schemas.",
     "responsibilities": [
       "Design RESTful microservices",
       "Maintain database indexes and query performance"
     ],
     "requirements": [
       "4+ years Node.js and TypeScript",
       "Production MongoDB experience"
     ],
     "skills": ["Node.js", "TypeScript", "Express", "MongoDB"]
   }
   ```
3. **View Own Jobs (`GET`), Update (`PUT`), & Delete (`DELETE`):**
   - `GET {{baseUrl}}/jobs/employer/my-jobs`
   - `PUT {{baseUrl}}/jobs/<jobId>` → `{ "status": "closed" }`
   - `DELETE {{baseUrl}}/jobs/<jobId>`
4. **Review Applicants, Download Resume PDF, & Update Status:**
   - `GET {{baseUrl}}/applications/employer` *(supports `?jobId=...&status=...`)*
   - `GET {{baseUrl}}/applications/<applicationId>/resume` *(click **Send and Download** in Postman to save the PDF)*
   - `PUT {{baseUrl}}/applications/<applicationId>/status`
   ```json
   {
     "status": "shortlisted"
   }
   ```
   *(Valid statuses: `pending`, `reviewing`, `shortlisted`, `accepted`, `rejected`)*

---

## 6. Job Seeker Endpoints (Requires Job Seeker Bearer Token)

1. **Update Profile & Upload PDF Resume (`PUT` `form-data`):**
   - `PUT {{baseUrl}}/users/profile`
   - **Body → `form-data`:**
     - `headline` (Text): `Full-Stack Software Engineer`
     - `location` (Text): `San Francisco, CA`
     - `skills` (Text): `React, TypeScript, Node.js, MongoDB`
     - `experienceSummary` (Text): `3 years full-stack development`
     - `resume` (File): select a `.pdf` file (max 5MB)
   - Download saved resume: `GET {{baseUrl}}/users/profile/resume`

2. **Apply to a Job (`POST` `form-data`):**
   - `POST {{baseUrl}}/applications`
   - **Body → `form-data`:**
     - `jobId` (Text): `<jobId>`
     - `coverLetter` (Text): `I am excited to apply for this position.`
     - `resume` (File, optional if already saved on profile): select a `.pdf` file

3. **Track Applications & Withdraw (`GET` / `DELETE`):**
   - `GET {{baseUrl}}/applications/my-applications`
   - `DELETE {{baseUrl}}/applications/<applicationId>`

4. **Save & Unsave Jobs (`POST` / `GET` / `DELETE`):**
   - `POST {{baseUrl}}/saved-jobs/<jobId>`
   - `GET {{baseUrl}}/saved-jobs`
   - `DELETE {{baseUrl}}/saved-jobs/<jobId>`

5. **Report a Job (`POST`):**
   - `POST {{baseUrl}}/jobs/<jobId>/report`
   ```json
   {
     "reason": "Outdated or inaccurate role details."
   }
   ```

---

## 7. Quick Recommended End-to-End Postman Test Order

1. `GET {{baseUrl}}/jobs` → verify seeded jobs load (`200 OK`) and copy one `_id`.
2. `POST {{baseUrl}}/auth/setup-admin` → claim Admin token.
3. `POST {{baseUrl}}/auth/register` → register an Employer (copy `user._id`) and verify `POST {{baseUrl}}/jobs` returns `403` while unapproved.
4. Switch back to Admin token → `PUT {{baseUrl}}/admin/users/<employerId>/approval` with `{"approvalStatus": "approved"}` → `200 OK`.
5. Switch back to Employer token → `POST {{baseUrl}}/jobs` → `201 Created` (copy new `job._id`).
6. `POST {{baseUrl}}/auth/register` → register a Job Seeker → `POST {{baseUrl}}/applications` (`form-data` with `.pdf`) → `201 Created`.
7. Repeat `POST {{baseUrl}}/applications` for the same `jobId` → verify `409 Conflict` duplicate protection.
8. Switch to Employer token → `GET {{baseUrl}}/applications/employer` → `PUT {{baseUrl}}/applications/<appId>/status` (`shortlisted`).
9. Switch to Job Seeker token → `GET {{baseUrl}}/applications/my-applications` → verify status is `shortlisted`, then test `DELETE {{baseUrl}}/applications/<appId>`.

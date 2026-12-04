# CareerConnect – Online Job Portal

## 1. Project Overview
CareerConnect is a full-stack MERN-based job portal that connects job seekers, employers, and administrators through a centralized recruitment platform.

## 2. Problem Statement
Traditional job portals often lack verified employers, transparent salary information, secure resume management, and application tracking.

## 3. Key Features
- Role-based login for Admin, Employers, and Job Seekers.
- Employer verification and approval.
- Job posting, searching, and filtering.
- PDF resume upload and download.
- Online job applications and status tracking.
- Saved jobs and job reporting.
- Admin dashboard and analytics.

## 4. Technology Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS.
- **Backend:** Node.js, Express.js.
- **Database:** MongoDB, Mongoose.
- **Authentication:** JWT, bcryptjs.
- **Libraries:** Axios, Recharts, Multer, Lucide React.

## 5. User Roles

**Admin**
- Manage users and job listings.
- Approve or reject employers.
- Monitor platform analytics.

**Employer**
- Create company profiles.
- Post and manage jobs.
- Review applicants and download resumes.

**Job Seeker**
- Create profiles and upload resumes.
- Search and apply for jobs.
- Save jobs and track applications.

## 6. Database Structure
The project uses MongoDB with six main collections:
- Users
- Companies
- Jobs
- Applications
- Saved Jobs
- Contact Messages

## 7. Security Features
- Password hashing using bcryptjs.
- JWT-based authentication.
- Role-based access control.
- Secure PDF file uploads.
- Input sanitization and ownership validation.

## 8. Architecture
The application follows MVC architecture with a React frontend and Express REST APIs. MongoDB manages application data, while Node.js handles backend operations.

## 9. How to Run
```bash
npm install
npm run dev
```
Open: `http://localhost:3000`

## 10. Future Enhancements
- Automated email notifications.
- AI-based resume matching.
- Candidate-job recommendation system.
- Employer team management.

## 11. Conclusion
CareerConnect provides a centralized and secure recruitment platform that simplifies job searching, hiring, and application management.

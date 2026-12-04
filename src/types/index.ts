export type UserRole = 'admin' | 'employer' | 'jobseeker';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  profileImage: string;
  headline: string;
  bio: string;
  location: string;
  skills: string[];
  experienceSummary: string;
  resumeUrl: string;
  resumeName: string;
  isApproved: boolean;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface Company {
  _id: string;
  employerId: string;
  companyName: string;
  logo: string;
  description: string;
  website: string;
  location: string;
  industry: string;
  companySize: string;
  foundedYear: number | null;
  openRoles?: number;
  createdAt: string;
}

export type JobType = 'Full-Time' | 'Part-Time' | 'Contract' | 'Remote' | 'Internship';
export type ExperienceLevel = 'Entry' | 'Mid' | 'Senior' | 'Lead';
export type JobStatus = 'active' | 'closed' | 'draft';

export interface JobReport {
  userId: string;
  reason: string;
  createdAt: string;
}

export interface Job {
  _id: string;
  employerId: string | { _id: string; name: string; email: string };
  companyId: Company;
  title: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
  location: string;
  category: string;
  jobType: JobType;
  experienceLevel: ExperienceLevel;
  salaryMin: number;
  salaryMax: number;
  status: JobStatus;
  isFeatured: boolean;
  reports?: JobReport[];
  applicantCount?: number;
  totalApplicants?: number;
  pendingApplicants?: number;
  createdAt: string;
}

export type ApplicationStatus = 'pending' | 'reviewing' | 'shortlisted' | 'accepted' | 'rejected';

export interface Application {
  _id: string;
  jobId: Job;
  jobSeekerId: User;
  employerId: string | User;
  resume: string;
  resumeOriginalName: string;
  coverLetter: string;
  status: ApplicationStatus;
  appliedAt: string;
}

export interface SavedJobItem {
  _id: string;
  jobSeekerId: string;
  jobId: Job;
  createdAt: string;
}

export interface Pagination {
  total: number;
  page: number;
  pages: number;
  limit?: number;
}

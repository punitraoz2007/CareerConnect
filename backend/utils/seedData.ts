import crypto from 'crypto';
import { User } from '../models/User.ts';
import { Company } from '../models/Company.ts';
import { Job } from '../models/Job.ts';
import { Application } from '../models/Application.ts';
import { SavedJob } from '../models/SavedJob.ts';
import { writeSampleResumePdf } from './fileHelper.ts';

function monthsAgo(months: number, dayOffset = 0): Date {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  date.setDate(Math.max(1, date.getDate() - dayOffset));
  return date;
}

export async function seedInitialData(): Promise<void> {
  // Optionally bootstrap or sync admin from environment variables if configured
  const envAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envAdminPass = process.env.ADMIN_PASSWORD?.trim();
  if (envAdminEmail && envAdminPass && envAdminPass.length >= 6) {
    const existingAdminByEmail = await User.findOne({ email: envAdminEmail }).select('+password');
    if (!existingAdminByEmail) {
      await User.create({
        name: 'Platform Administrator',
        email: envAdminEmail,
        password: envAdminPass,
        role: 'admin',
        isApproved: true,
        approvalStatus: 'approved',
        headline: 'System Administrator',
      });
      console.log(`[Seed] Admin account provisioned from environment for ${envAdminEmail}`);
    } else {
      const passwordMatches = await existingAdminByEmail.comparePassword(envAdminPass);
      if (!passwordMatches || existingAdminByEmail.role !== 'admin') {
        existingAdminByEmail.role = 'admin';
        existingAdminByEmail.isApproved = true;
        existingAdminByEmail.approvalStatus = 'approved';
        existingAdminByEmail.password = envAdminPass;
        await existingAdminByEmail.save();
        console.log(`[Seed] Admin account credentials synced from environment for ${envAdminEmail}`);
      }
    }
  }

  const companyCount = await Company.countDocuments();
  const jobCount = await Job.countDocuments();
  if (companyCount > 0 || jobCount > 0) {
    return;
  }

  const demoPassword =
    process.env.DEMO_ACCOUNT_PASSWORD?.trim() || crypto.randomBytes(24).toString('hex');

  // Seed Employer Accounts (4 approved, 1 pending for Admin Approval demonstration)
  const employers = await User.create([
    {
      name: 'Elena Vance',
      email: 'elena.vance@velocecloud.example',
      password: demoPassword,
      role: 'employer',
      phone: '+1 (415) 555-0142',
      profileImage: '/src/assets/images/avatar_employer_lead_1796043974141.jpg',
      headline: 'VP of Engineering at Veloce Cloud',
      location: 'San Francisco, CA',
      isApproved: true,
      approvalStatus: 'approved',
      createdAt: monthsAgo(5, 4),
    },
    {
      name: 'Marcus Chen',
      email: 'marcus.chen@meridianhealth.example',
      password: demoPassword,
      role: 'employer',
      phone: '+1 (617) 555-0188',
      headline: 'Head of Talent at Meridian Health Systems',
      location: 'Boston, MA',
      isApproved: true,
      approvalStatus: 'approved',
      createdAt: monthsAgo(4, 10),
    },
    {
      name: 'Sonia Patel',
      email: 'sonia.patel@northstarrobotics.example',
      password: demoPassword,
      role: 'employer',
      phone: '+1 (512) 555-0193',
      headline: 'Director of People Operations',
      location: 'Austin, TX',
      isApproved: true,
      approvalStatus: 'approved',
      createdAt: monthsAgo(3, 6),
    },
    {
      name: 'David Lindqvist',
      email: 'david.lindqvist@finledger.example',
      password: demoPassword,
      role: 'employer',
      phone: '+1 (212) 555-0165',
      headline: 'Engineering Manager at FinLedger',
      location: 'New York, NY',
      isApproved: true,
      approvalStatus: 'approved',
      createdAt: monthsAgo(2, 12),
    },
    {
      name: 'Claire Moreau',
      email: 'claire.moreau@kestrel-ai.example',
      password: demoPassword,
      role: 'employer',
      phone: '+1 (206) 555-0119',
      headline: 'Co-Founder at Kestrel Applied AI',
      location: 'Seattle, WA',
      isApproved: false,
      approvalStatus: 'pending',
      createdAt: monthsAgo(0, 2),
    },
  ]);

  // Seed Job Seeker Accounts
  const seekers = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'aarav.mehta@candidate.example',
      password: demoPassword,
      role: 'jobseeker',
      phone: '+1 (415) 555-0131',
      profileImage: '/src/assets/images/avatar_seeker_engineer_1796043974376.jpg',
      headline: 'Full-Stack Software Engineer (TypeScript, React, Node.js)',
      bio: 'Built distributed SaaS workflows and high-throughput REST APIs over 4 years across fintech and developer tooling.',
      location: 'San Francisco, CA',
      skills: ['TypeScript', 'React', 'Node.js', 'MongoDB', 'PostgreSQL', 'Docker'],
      experienceSummary: '4+ years building full-stack web platforms and cloud APIs.',
      resumeUrl: writeSampleResumePdf(
        'sample-aarav-mehta-resume.pdf',
        'Aarav Mehta',
        'Full-Stack Software Engineer'
      ),
      resumeName: 'Aarav_Mehta_Resume.pdf',
      isApproved: true,
      approvalStatus: 'approved',
      createdAt: monthsAgo(4, 3),
    },
    {
      name: 'Hannah Brooks',
      email: 'hannah.brooks@candidate.example',
      password: demoPassword,
      role: 'jobseeker',
      phone: '+1 (646) 555-0174',
      headline: 'Senior Product Designer — Design Systems & B2B SaaS',
      bio: 'Designing accessible enterprise dashboards, multi-role workflows, and component libraries.',
      location: 'New York, NY',
      skills: ['Figma', 'Design Systems', 'UX Research', 'Prototyping', 'Accessibility'],
      experienceSummary: '6 years leading product design for B2B cloud products.',
      resumeUrl: writeSampleResumePdf(
        'sample-hannah-brooks-resume.pdf',
        'Hannah Brooks',
        'Senior Product Designer'
      ),
      resumeName: 'Hannah_Brooks_Portfolio_Resume.pdf',
      isApproved: true,
      approvalStatus: 'approved',
      createdAt: monthsAgo(2, 8),
    },
    {
      name: 'Liam OConnor',
      email: 'liam.oconnor@candidate.example',
      password: demoPassword,
      role: 'jobseeker',
      phone: '+1 (312) 555-0155',
      headline: 'Data Scientist & ML Infrastructure Engineer',
      bio: 'Specializing in forecasting pipelines, Python analytics, and production ML observability.',
      location: 'Chicago, IL',
      skills: ['Python', 'PyTorch', 'SQL', 'Airflow', 'Spark'],
      experienceSummary: '3 years in applied machine learning and data engineering.',
      resumeUrl: writeSampleResumePdf(
        'sample-liam-oconnor-resume.pdf',
        'Liam OConnor',
        'Data Scientist'
      ),
      resumeName: 'Liam_OConnor_CV.pdf',
      isApproved: true,
      approvalStatus: 'approved',
      createdAt: monthsAgo(1, 5),
    },
  ]);

  // Seed Companies
  const companies = await Company.create([
    {
      employerId: employers[0]._id,
      companyName: 'Veloce Cloud',
      logo: 'veloce',
      description:
        'Veloce Cloud builds edge compute orchestration and zero-downtime deployment pipelines for modern engineering organizations worldwide.',
      website: 'https://velocecloud.example.com',
      location: 'San Francisco, CA',
      industry: 'Cloud Infrastructure',
      companySize: '201-500 employees',
      foundedYear: 2019,
    },
    {
      employerId: employers[1]._id,
      companyName: 'Meridian Health',
      logo: 'meridian',
      description:
        'Meridian Health partners with regional hospital networks to modernize patient triage, clinical scheduling, and interoperability records.',
      website: 'https://meridianhealth.example.com',
      location: 'Boston, MA',
      industry: 'Healthcare Technology',
      companySize: '501-1000 employees',
      foundedYear: 2017,
    },
    {
      employerId: employers[2]._id,
      companyName: 'Northstar Robotics',
      logo: 'northstar',
      description:
        'Northstar Robotics develops autonomous warehouse logistics fleets and fleet telemetry software used across North American distribution hubs.',
      website: 'https://northstarrobotics.example.com',
      location: 'Austin, TX',
      industry: 'Robotics & Automation',
      companySize: '101-250 employees',
      foundedYear: 2020,
    },
    {
      employerId: employers[3]._id,
      companyName: 'FinLedger',
      logo: 'finledger',
      description:
        'FinLedger provides real-time treasury reconciliation, automated audit ledgers, and multi-currency compliance APIs for high-growth CFO teams.',
      website: 'https://finledger.example.com',
      location: 'New York, NY',
      industry: 'Financial Technology',
      companySize: '51-200 employees',
      foundedYear: 2021,
    },
    {
      employerId: employers[4]._id,
      companyName: 'Kestrel Applied AI',
      logo: 'kestrel',
      description:
        'Kestrel Applied AI creates domain-tuned document intelligence workflows for legal, insurance, and maritime logistics operators.',
      website: 'https://kestrel-ai.example.com',
      location: 'Seattle, WA',
      industry: 'Artificial Intelligence',
      companySize: '11-50 employees',
      foundedYear: 2023,
    },
  ]);

  // Seed Jobs across categories and months
  const jobs = await Job.create([
    {
      employerId: employers[0]._id,
      companyId: companies[0]._id,
      title: 'Senior Full-Stack Engineer',
      description:
        'Join our core platform squad to architect multi-region control planes, high-contrast observability dashboards, and resilient REST APIs powering thousands of production clusters.',
      responsibilities: [
        'Design and ship end-to-end TypeScript services in Node.js, Express, and MongoDB.',
        'Collaborate with product designers to build crisp, responsive React interfaces.',
        'Optimize database indexing strategies and query latencies across distributed collections.',
        'Mentor mid-level engineers through architecture reviews and constructive code feedback.',
      ],
      requirements: [
        '4+ years of production experience with React, TypeScript, and Node.js.',
        'Strong command of MongoDB or relational data modeling and API security.',
        'Experience diagnosing performance bottlenecks in full-stack web applications.',
      ],
      skills: ['TypeScript', 'React', 'Node.js', 'MongoDB', 'Tailwind CSS', 'REST APIs'],
      location: 'San Francisco, CA',
      category: 'Software Engineering',
      jobType: 'Full-Time',
      experienceLevel: 'Senior',
      salaryMin: 155000,
      salaryMax: 195000,
      status: 'active',
      isFeatured: true,
      createdAt: monthsAgo(0, 2),
    },
    {
      employerId: employers[3]._id,
      companyId: companies[3]._id,
      title: 'Staff Product Designer, Design Systems',
      description:
        'Lead the evolution of FinLedger’s unified component library, typographic standards, and high-density financial reconciliation tables used daily by corporate controllers.',
      responsibilities: [
        'Own our multi-brand Figma token system and React component documentation.',
        'Partner with frontend engineers to ensure WCAG AA contrast and keyboard accessibility.',
        'Conduct usability sessions with enterprise finance teams to simplify complex workflows.',
      ],
      requirements: [
        '5+ years designing complex B2B SaaS products or fintech workflows.',
        'Demonstrated portfolio showcasing data tables, forms, and system-level thinking.',
        'Strong communication skills bridging design intent and frontend engineering.',
      ],
      skills: ['Figma', 'Design Systems', 'Accessibility', 'SaaS UX', 'Prototyping'],
      location: 'New York, NY',
      category: 'Design & UX',
      jobType: 'Full-Time',
      experienceLevel: 'Lead',
      salaryMin: 160000,
      salaryMax: 200000,
      status: 'active',
      isFeatured: true,
      createdAt: monthsAgo(0, 4),
    },
    {
      employerId: employers[1]._id,
      companyId: companies[1]._id,
      title: 'Clinical Data Platform Engineer',
      description:
        'Build fault-tolerant HL7/FHIR ingestion services and analytics pipelines that help Meridian Health clinicians coordinate patient care faster and with fewer errors.',
      responsibilities: [
        'Develop secure backend data pipelines with strict audit logging and role authorization.',
        'Maintain automated test suites covering schema validation and edge-case transforms.',
        'Work closely with hospital IT directors during regional onboarding rollouts.',
      ],
      requirements: [
        '3+ years in backend engineering using Python, Node.js, or Go.',
        'Familiarity with healthcare interoperability standards or regulated data environments.',
        'Strong grasp of encryption at rest, RBAC, and API authentication.',
      ],
      skills: ['Node.js', 'Python', 'MongoDB', 'HL7/FHIR', 'Security'],
      location: 'Boston, MA',
      category: 'Data & Analytics',
      jobType: 'Full-Time',
      experienceLevel: 'Mid',
      salaryMin: 130000,
      salaryMax: 162000,
      status: 'active',
      isFeatured: true,
      createdAt: monthsAgo(0, 6),
    },
    {
      employerId: employers[2]._id,
      companyId: companies[2]._id,
      title: 'Frontend Engineer, Fleet Telemetry',
      description:
        'Craft real-time fleet health dashboards, route diagnostics, and operator tools for autonomous warehouse robotics deployments across North America.',
      responsibilities: [
        'Implement responsive React dashboards with Recharts analytics and crisp state management.',
        'Reduce bundle sizes and improve frame pacing for live telemetry views.',
        'Collaborate with embedded systems engineers on diagnostic API contracts.',
      ],
      requirements: [
        '2+ years building modern React + TypeScript web applications.',
        'Experience with data visualization libraries and REST/WebSocket consumption.',
        'Eye for clean spatial hierarchy and zero-clutter operator interfaces.',
      ],
      skills: ['React', 'TypeScript', 'Tailwind CSS', 'Recharts', 'Vite'],
      location: 'Austin, TX',
      category: 'Software Engineering',
      jobType: 'Full-Time',
      experienceLevel: 'Mid',
      salaryMin: 120000,
      salaryMax: 150000,
      status: 'active',
      isFeatured: true,
      createdAt: monthsAgo(1, 3),
    },
    {
      employerId: employers[0]._id,
      companyId: companies[0]._id,
      title: 'Cloud Security & Compliance Lead',
      description:
        'Own infrastructure security posture, SOC 2 controls, and automated vulnerability gating across Veloce Cloud’s global edge nodes.',
      responsibilities: [
        'Lead threat modeling reviews for new developer-facing APIs and IAM systems.',
        'Automate container scanning, dependency auditing, and least-privilege policies.',
        'Serve as primary technical liaison for enterprise security questionnaires.',
      ],
      requirements: [
        '5+ years in application or cloud infrastructure security.',
        'Deep understanding of JWT authentication, OAuth 2.0, and network isolation.',
        'Experience scaling compliance programs in fast-moving engineering teams.',
      ],
      skills: ['AppSec', 'Cloud IAM', 'Kubernetes', 'SOC 2', 'Threat Modeling'],
      location: 'Remote (US)',
      category: 'Cybersecurity',
      jobType: 'Remote',
      experienceLevel: 'Lead',
      salaryMin: 170000,
      salaryMax: 215000,
      status: 'active',
      isFeatured: true,
      createdAt: monthsAgo(1, 12),
    },
    {
      employerId: employers[3]._id,
      companyId: companies[3]._id,
      title: 'Product Manager, Treasury Automation',
      description:
        'Define the product roadmap for automated cash-flow forecasting and multi-bank reconciliation workflows serving mid-market finance teams.',
      responsibilities: [
        'Synthesize customer interviews into crisp PRDs and phased release milestones.',
        'Partner with engineering and design leads to ship high-impact quarterly deliverables.',
        'Track adoption metrics and refine onboarding funnels.',
      ],
      requirements: [
        '3+ years in B2B SaaS or fintech product management.',
        'Ability to translate complex accounting requirements into intuitive product flows.',
      ],
      skills: ['Product Strategy', 'Fintech', 'SQL', 'User Research', 'Roadmapping'],
      location: 'New York, NY',
      category: 'Product Management',
      jobType: 'Full-Time',
      experienceLevel: 'Mid',
      salaryMin: 135000,
      salaryMax: 165000,
      status: 'active',
      isFeatured: true,
      createdAt: monthsAgo(2, 4),
    },
    {
      employerId: employers[1]._id,
      companyId: companies[1]._id,
      title: 'B2B Growth Marketing Manager',
      description:
        'Lead demand generation, technical content campaigns, and enterprise webinar programs for Meridian Health’s clinical operations suite.',
      responsibilities: [
        'Plan and execute multi-channel acquisition campaigns targeting health system executives.',
        'Analyze funnel conversion from content touchpoints through qualified pipeline.',
        'Collaborate with clinical advisors on authoritative whitepapers and case studies.',
      ],
      requirements: [
        '3+ years in B2B SaaS or healthcare technology marketing.',
        'Hands-on experience with attribution analytics and lifecycle email automation.',
      ],
      skills: ['Demand Generation', 'B2B Content', 'SEO', 'Analytics', 'Lifecycle Marketing'],
      location: 'Boston, MA',
      category: 'Marketing & Growth',
      jobType: 'Full-Time',
      experienceLevel: 'Mid',
      salaryMin: 98000,
      salaryMax: 124000,
      status: 'active',
      isFeatured: false,
      createdAt: monthsAgo(2, 16),
    },
    {
      employerId: employers[2]._id,
      companyId: companies[2]._id,
      title: 'Software Engineering Intern (Summer 2027)',
      description:
        '12-week paid engineering internship working alongside senior mentors on Northstar’s simulation tooling and internal developer dashboard.',
      responsibilities: [
        'Build modular React dashboard features and backend Express endpoints.',
        'Write unit and integration tests and participate in daily team standups.',
      ],
      requirements: [
        'Pursuing a B.S. or M.S. in Computer Science or related technical field.',
        'Coursework or project experience with JavaScript/TypeScript and databases.',
      ],
      skills: ['JavaScript', 'React', 'Node.js', 'Git', 'MongoDB'],
      location: 'Austin, TX',
      category: 'Software Engineering',
      jobType: 'Internship',
      experienceLevel: 'Entry',
      salaryMin: 52000,
      salaryMax: 68000,
      status: 'active',
      isFeatured: false,
      createdAt: monthsAgo(3, 5),
    },
    {
      employerId: employers[0]._id,
      companyId: companies[0]._id,
      title: 'Technical Account Executive',
      description:
        'Guide mid-market engineering leaders from technical evaluation through multi-year enterprise expansion on Veloce Cloud.',
      responsibilities: [
        'Run consultative discovery calls and coordinate solution architecture demos.',
        'Manage full-cycle enterprise deals and build long-term customer relationships.',
      ],
      requirements: [
        '3+ years closing B2B developer tools or cloud infrastructure contracts.',
        'Clear written and verbal communication with technical buyers.',
      ],
      skills: ['Enterprise Sales', 'Cloud SaaS', 'Solution Selling', 'CRM'],
      location: 'Remote (US)',
      category: 'Sales & Operations',
      jobType: 'Remote',
      experienceLevel: 'Mid',
      salaryMin: 115000,
      salaryMax: 155000,
      status: 'active',
      isFeatured: false,
      createdAt: monthsAgo(4, 2),
    },
    {
      employerId: employers[3]._id,
      companyId: companies[3]._id,
      title: 'Financial Operations Analyst (Contract)',
      description:
        '6-month contract supporting automated ledger verification, enterprise client migrations, and reconciliation QA.',
      responsibilities: [
        'Audit multi-currency ledger imports and document edge-case reconciliation rules.',
        'Partner with product engineering to turn manual exception checks into automated rules.',
      ],
      requirements: [
        '2+ years in corporate finance, accounting operations, or fintech implementation.',
        'Strong Excel/SQL fluency and meticulous attention to numerical accuracy.',
      ],
      skills: ['SQL', 'Financial Modeling', 'Reconciliation', 'Excel'],
      location: 'New York, NY',
      category: 'Finance & Accounting',
      jobType: 'Contract',
      experienceLevel: 'Entry',
      salaryMin: 82000,
      salaryMax: 105000,
      status: 'active',
      isFeatured: false,
      createdAt: monthsAgo(5, 1),
    },
  ]);

  // Seed Sample Applications so Employer and Admin Dashboards reflect real relational data
  await Application.create([
    {
      jobId: jobs[0]._id,
      jobSeekerId: seekers[0]._id,
      employerId: employers[0]._id,
      resume: seekers[0].resumeUrl,
      resumeOriginalName: seekers[0].resumeName,
      coverLetter:
        'I have spent the past four years building TypeScript and Node.js services backed by MongoDB and would love to help scale Veloce Cloud’s control plane.',
      status: 'shortlisted',
      appliedAt: monthsAgo(0, 1),
    },
    {
      jobId: jobs[3]._id,
      jobSeekerId: seekers[0]._id,
      employerId: employers[2]._id,
      resume: seekers[0].resumeUrl,
      resumeOriginalName: seekers[0].resumeName,
      coverLetter:
        'Excited by Northstar Robotics’ telemetry interfaces—my background in React and Recharts aligns closely with your fleet dashboard goals.',
      status: 'pending',
      appliedAt: monthsAgo(0, 2),
    },
    {
      jobId: jobs[1]._id,
      jobSeekerId: seekers[1]._id,
      employerId: employers[3]._id,
      resume: seekers[1].resumeUrl,
      resumeOriginalName: seekers[1].resumeName,
      coverLetter:
        'As a design systems lead for B2B SaaS, I am passionate about bringing accessible typography and high-clarity data tables to FinLedger.',
      status: 'accepted',
      appliedAt: monthsAgo(0, 3),
    },
    {
      jobId: jobs[2]._id,
      jobSeekerId: seekers[2]._id,
      employerId: employers[1]._id,
      resume: seekers[2].resumeUrl,
      resumeOriginalName: seekers[2].resumeName,
      coverLetter:
        'My background building regulated Python and Node.js data pipelines maps directly to Meridian Health’s clinical ingestion platform.',
      status: 'reviewing',
      appliedAt: monthsAgo(0, 1),
    },
  ]);

  // Seed Saved Job
  await SavedJob.create([
    {
      jobSeekerId: seekers[0]._id,
      jobId: jobs[4]._id,
    },
    {
      jobSeekerId: seekers[1]._id,
      jobId: jobs[5]._id,
    },
  ]);

  console.log('[Seed] Initial CareerConnect MongoDB data seeded successfully.');
}

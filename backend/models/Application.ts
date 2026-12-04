import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type ApplicationStatus = 'pending' | 'reviewing' | 'shortlisted' | 'accepted' | 'rejected';

export interface IApplication extends Document {
  jobId: Types.ObjectId;
  jobSeekerId: Types.ObjectId;
  employerId: Types.ObjectId;
  resume: string;
  resumeOriginalName: string;
  coverLetter: string;
  status: ApplicationStatus;
  appliedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const applicationSchema = new Schema<IApplication>(
  {
    jobId: {
      type: Schema.Types.ObjectId,
      ref: 'Job',
      required: [true, 'Job ID is required'],
      index: true,
    },
    jobSeekerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Job Seeker ID is required'],
      index: true,
    },
    employerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Employer ID is required'],
      index: true,
    },
    resume: {
      type: String,
      required: [true, 'A PDF resume is required to apply'],
      trim: true,
    },
    resumeOriginalName: {
      type: String,
      default: 'resume.pdf',
    },
    coverLetter: {
      type: String,
      trim: true,
      maxlength: [3000, 'Cover letter cannot exceed 3000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'reviewing', 'shortlisted', 'accepted', 'rejected'],
      default: 'pending',
      index: true,
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate applications for the same job by the same job seeker
applicationSchema.index({ jobId: 1, jobSeekerId: 1 }, { unique: true });

export const Application: Model<IApplication> =
  mongoose.models.Application || mongoose.model<IApplication>('Application', applicationSchema);

import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface ICompany extends Document {
  employerId: Types.ObjectId;
  companyName: string;
  logo: string;
  description: string;
  website: string;
  location: string;
  industry: string;
  companySize: string;
  foundedYear: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const companySchema = new Schema<ICompany>(
  {
    employerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Employer reference is required'],
      index: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [120, 'Company name cannot exceed 120 characters'],
    },
    logo: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Company description is required'],
      trim: true,
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      required: [true, 'Company location is required'],
      trim: true,
    },
    industry: {
      type: String,
      required: [true, 'Industry is required'],
      trim: true,
    },
    companySize: {
      type: String,
      trim: true,
      default: '51-200 employees',
    },
    foundedYear: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

companySchema.index({ companyName: 'text', industry: 'text', location: 'text' });

export const Company: Model<ICompany> =
  mongoose.models.Company || mongoose.model<ICompany>('Company', companySchema);

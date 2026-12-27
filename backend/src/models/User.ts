import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  email: string;
  passwordHash?: string;
  name?: string;
  username: string;
  githubId?: string;
  githubToken?: string;
  githubUrl?: string;
  linkedinId?: string;
  linkedinToken?: string;
  linkedinUrl?: string;
  leetcodeUrl?: string;
  portfolioUrl?: string;
  resumeFileId?: mongoose.Types.ObjectId;
  isRecruiter: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema(
  {
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String },
    name: { type: String },
    username: { type: String, required: true, unique: true },
    githubId: { type: String },
    githubToken: { type: String },
    githubUrl: { type: String },
    linkedinId: { type: String },
    linkedinToken: { type: String },
    linkedinUrl: { type: String },
    leetcodeUrl: { type: String },
    portfolioUrl: { type: String },
    resumeFileId: { type: Schema.Types.ObjectId },
    isRecruiter: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', UserSchema);

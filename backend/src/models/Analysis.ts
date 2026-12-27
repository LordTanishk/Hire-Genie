import mongoose, { Schema, Document } from 'mongoose';

export interface IAnalysis extends Document {
  userId: mongoose.Types.ObjectId;
  resumeId?: mongoose.Types.ObjectId;
  status: 'pending' | 'processing' | 'complete' | 'failed';
  currentStep?: string;
  stepProgress: number;
  
  // Scoring
  compositeScore?: number;
  technicalScore?: number;
  hrScore?: number;
  profileScore?: any;
  scoreBreakdown?: any;
  
  // Intelligence
  skills?: any;
  roadmap?: any;
  recommendedBuilds?: any;
  companies?: any;
  referrals?: any;
  hiringSignal?: any;
  _meta?: any;
  
  // Raw Data
  resumeData?: any;
  githubData?: any;
  leetcodeData?: any;
  linkedinData?: any;
  
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AnalysisSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    resumeId: { type: Schema.Types.ObjectId, ref: 'Resume' },
    status: {
      type: String,
      default: 'pending',
      enum: ['pending', 'processing', 'complete', 'failed'],
    },
    currentStep: { type: String },
    stepProgress: { type: Number, default: 0 },
    
    compositeScore: { type: Number },
    technicalScore: { type: Number },
    hrScore: { type: Number },
    scoreBreakdown: { type: Schema.Types.Mixed },
    
    skills: { type: Schema.Types.Mixed },
    roadmap: { type: Schema.Types.Mixed },
    recommendedBuilds: { type: Schema.Types.Mixed },
    companies: { type: Schema.Types.Mixed },
    referrals: { type: Schema.Types.Mixed },
    hiringSignal: { type: Schema.Types.Mixed },
    
    resumeData: { type: Schema.Types.Mixed },
    githubData: { type: Schema.Types.Mixed },
    leetcodeData: { type: Schema.Types.Mixed },
    linkedinData: { type: Schema.Types.Mixed },
    
    error: { type: String },
  },
  { timestamps: true }
);

export const Analysis = mongoose.model<IAnalysis>('Analysis', AnalysisSchema);

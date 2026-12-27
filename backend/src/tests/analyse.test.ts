import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../server';
import { User } from '../models/User';
import { Analysis } from '../models/Analysis';

// Mock dependencies
jest.mock('../lib/groqService', () => ({
  runGroqIntelligence: jest.fn().mockResolvedValue({
    profileScore: { total: 85, technical: 60, hr: 25, breakdown: {} },
    skills: { provenSkills: [], developingSkills: [], opportunityAreas: [] },
    hiringSignal: { verdict: 'Yes', summary: 'Strong candidate' },
    roadmap: { week1_4: [], week5_8: [], week9_12: [] },
    recommendedBuilds: [],
    companies: [],
    referrals: {}
  })
}));

let mongoServer: MongoMemoryServer;
let token: string;
let userId: string;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  await mongoose.connect(uri);

  // Setup test user
  const user = await User.create({
    email: 'analyse@example.com',
    password: 'password123',
    name: 'Analyse Tester',
    username: 'analysetest'
  });
  userId = user._id.toString();

  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'analyse@example.com', password: 'password123' });
  
  token = res.body.token;
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

afterEach(async () => {
  await Analysis.deleteMany({});
});

describe('Analyse Routes', () => {
  describe('POST /api/analyse', () => {
    it('should return analysisId and start pipeline', async () => {
      const res = await request(app)
        .post('/api/analyse')
        .set('Authorization', `Bearer ${token}`)
        // Mock a simple fields since we don't have a buffer upload in this basic test
        .field('githubOverride', 'https://github.com/analysetest');
      
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('analysisId');

      // Check DB
      const analysisCheck = await Analysis.findById(res.body.analysisId);
      expect(analysisCheck).not.toBeNull();
      expect(analysisCheck?.status).toBe('pending');
      expect(analysisCheck?.userId.toString()).toBe(userId);
    });

    it('should fail if unauthenticated', async () => {
      const res = await request(app)
        .post('/api/analyse')
        .field('githubOverride', 'https://github.com/analysetest');
      
      expect(res.status).toBe(401); // Assuming auth middleware returns 401
    });
  });
});

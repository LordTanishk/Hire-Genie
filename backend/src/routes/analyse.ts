import { Router, Request, Response } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import { GridFSBucket } from 'mongodb';
import { Readable } from 'stream';
import { verifyJWT } from '../middleware/auth';
import { Analysis } from '../models/Analysis';
import { User } from '../models/User';
import { Analytics } from '../models/Analytics';
import { parseResume } from '../lib/resumeParser';
import { analyseGitHub, defaultGitHubResult } from '../lib/analysers/github';
import { analyseLeetCode, defaultLeetCodeResult } from '../lib/analysers/leetcode';
import { analyseLinkedIn, defaultLinkedInResult } from '../lib/analysers/linkedin';
import { runCrossVerification } from '../lib/verification/crossMatch';
import { runIntelligenceEngine } from '../lib/intelligenceEngine';
import { runGroqIntelligence } from '../lib/groqService';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

// ─────────────────────────────────────────────────────────────────────────────
//  HELPER: stream from GridFS into Buffer
// ─────────────────────────────────────────────────────────────────────────────

async function streamFromGridFS(fileId: mongoose.Types.ObjectId): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const db = mongoose.connection.db;
    if (!db) return reject(new Error('DB not connected'));
    const bucket = new GridFSBucket(db, { bucketName: 'resumes' });
    const chunks: Buffer[] = [];
    const stream = bucket.openDownloadStream(fileId as any);
    stream.on('data', (chunk: Buffer) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}

// ─────────────────────────────────────────────────────────────────────────────
//  HELPER: store file in GridFS
// ─────────────────────────────────────────────────────────────────────────────

async function storeInGridFS(
  buffer: Buffer,
  filename: string,
  userId: string
): Promise<mongoose.Types.ObjectId> {
  return new Promise((resolve, reject) => {
    const db = mongoose.connection.db;
    if (!db) return reject(new Error('DB not connected'));
    const bucket = new GridFSBucket(db, { bucketName: 'resumes' });
    const readable = Readable.from(buffer);
    const uploadStream = bucket.openUploadStream(filename, {
      metadata: { userId },
    });
    readable.pipe(uploadStream);
    uploadStream.on('finish', () => resolve(uploadStream.id as mongoose.Types.ObjectId));
    uploadStream.on('error', reject);
  });
}

// ─────────────────────────────────────────────────────────────────────────────
//  PIPELINE
// ─────────────────────────────────────────────────────────────────────────────

async function setProgress(analysisId: string, step: string, pct: number) {
  await Analysis.findByIdAndUpdate(analysisId, {
    status: 'processing',
    currentStep: step,
    stepProgress: pct,
  });
}

async function runAnalysisPipeline(
  analysisId: string,
  user: InstanceType<typeof User>,
  pdfBuffer?: Buffer,
  overrides?: { github?: string; linkedin?: string; leetcode?: string; portfolio?: string }
): Promise<void> {
  try {
    // ── Step 1: Resume parsing ──────────────────────────────────────────
    await setProgress(analysisId, 'resume', 10);

    let buffer = pdfBuffer;
    if (!buffer && user.resumeFileId) {
      buffer = await streamFromGridFS(new mongoose.Types.ObjectId(user.resumeFileId));
    }

    let resume: any = {};
    let parsedGithub = '';
    let parsedLinkedin = '';
    let parsedLeetcode = '';

    if (buffer) {
      resume = await parseResume(buffer);
      parsedGithub = resume.links?.github?.url || '';
      parsedLinkedin = resume.links?.linkedin?.url || '';
      parsedLeetcode = resume.links?.leetcode?.url || '';

      // Auto-populate profile links if empty
      if (!user.githubUrl && parsedGithub) { user.githubUrl = parsedGithub; }
      if (!user.linkedinUrl && parsedLinkedin) { user.linkedinUrl = parsedLinkedin; }
      if (!user.leetcodeUrl && parsedLeetcode) { user.leetcodeUrl = parsedLeetcode; }
      await user.save();
    }

    await setProgress(analysisId, 'resume', 20);

    // ── Step 2: Platform analysers ──────────────────────────────────────
    await setProgress(analysisId, 'analysers', 25);

    const finalGithub = overrides?.github || user.githubUrl || parsedGithub;
    const finalLinkedin = overrides?.linkedin || user.linkedinUrl || parsedLinkedin;
    const finalLeetcode = overrides?.leetcode || user.leetcodeUrl || parsedLeetcode;

    const [ghResult, liResult, lcResult] = await Promise.allSettled([
      analyseGitHub(user.githubToken, finalGithub),
      analyseLinkedIn(user.linkedinToken, finalLinkedin),
      analyseLeetCode(finalLeetcode),
    ]);

    const github = ghResult.status === 'fulfilled' ? ghResult.value : defaultGitHubResult();
    const linkedin = liResult.status === 'fulfilled' ? liResult.value : defaultLinkedInResult();
    const leetcode = lcResult.status === 'fulfilled' ? lcResult.value : defaultLeetCodeResult();

    await setProgress(analysisId, 'analysers', 60);

    // ── Step 3: Cross verification ──────────────────────────────────────
    await setProgress(analysisId, 'verification', 65);
    const conflicts = await runCrossVerification(resume, github, linkedin);
    await setProgress(analysisId, 'verification', 70);

    // ── Step 4: AI Career Intelligence Engine ──────────────────────────
    await setProgress(analysisId, 'intelligence', 75);

    const intelligenceResult = await runIntelligenceEngine({
      githubData: github,
      leetcodeData: leetcode,
      resumeText: resume.rawText || '',
      linkedinUrl: finalLinkedin,
      targetRole: overrides?.github ? "Software Engineer" : "Software Engineer" // Fallback
    });

    await setProgress(analysisId, 'intelligence', 90);

    // ── Step 5: Save ────────────────────────────────────────────────────
    await setProgress(analysisId, 'saving', 95);

    await Analysis.findByIdAndUpdate(analysisId, {
      status: 'complete',
      stepProgress: 100,
      currentStep: 'complete',
      compositeScore: intelligenceResult.profileScore.total,
      technicalScore: intelligenceResult.profileScore.technical,
      hrScore: intelligenceResult.profileScore.hr,
      scoreBreakdown: intelligenceResult.profileScore.breakdown,
      skills: intelligenceResult.skills,
      roadmap: intelligenceResult.roadmap,
      recommendedBuilds: intelligenceResult.recommendedBuilds,
      companies: intelligenceResult.companies,
      referrals: intelligenceResult.referrals,
      hiringSignal: intelligenceResult.hiringSignal,
      resumeData: resume,
      githubData: github,
      leetcodeData: leetcode,
      linkedinData: linkedin,
    });


    // Non-blocking analytics
    Analytics.create({ userId: user._id, event: 'analysis_complete' }).catch(() => { });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Pipeline error';
    await Analysis.findByIdAndUpdate(analysisId, {
      status: 'failed',
      error: message,
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/analyse
router.post(
  '/',
  verifyJWT,
  upload.single('resume'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;

      const analysis = await Analysis.create({ userId, status: 'pending', stepProgress: 0 });
      const analysisId = analysis._id.toString();

      const user = await User.findById(userId);
      if (!user) { res.status(404).json({ error: 'User not found' }); return; }

      let fileBuffer: Buffer | undefined;

      if (req.file) {
        // Store in GridFS
        const fileId = await storeInGridFS(req.file.buffer, req.file.originalname, userId);
        user.resumeFileId = fileId;
        await user.save();
        fileBuffer = req.file.buffer;
      }

      // Apply any manual overrides to user
      const overrides = {
        github: req.body.githubOverride,
        linkedin: req.body.linkedinOverride,
        leetcode: req.body.leetcodeOverride,
        portfolio: req.body.portfolioOverride
      };

      if (overrides.github) { user.githubUrl = overrides.github; await user.save(); }
      if (overrides.linkedin) { user.linkedinUrl = overrides.linkedin; await user.save(); }
      if (overrides.leetcode) { user.leetcodeUrl = overrides.leetcode; await user.save(); }

      // Fire and forget
      void runAnalysisPipeline(analysisId, user, fileBuffer, overrides);

      // Non-blocking analytics
      Analytics.create({ userId, event: 'analysis_start' }).catch(() => { });

      res.json({ analysisId });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Analysis start failed';
      res.status(500).json({ error: message });
    }
  }
);

// GET /api/analyse/status/:id  (SSE)
router.get(
  '/status/:id',
  verifyJWT,
  async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    let lastStep = '';
    let lastPct = -1;

    const send = (payload: object) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    const interval = setInterval(async () => {
      try {
        const doc = await Analysis.findById(id).lean();
        if (!doc) {
          send({ step: 'error', message: 'Analysis not found' });
          clearInterval(interval);
          res.end();
          return;
        }

        const changed = doc.currentStep !== lastStep || doc.stepProgress !== lastPct;
        if (changed) {
          lastStep = doc.currentStep || '';
          lastPct = doc.stepProgress || 0;
          send({ step: doc.currentStep, pct: doc.stepProgress, status: doc.status });
        }

        if (doc.status === 'complete') {
          send({ step: 'complete', pct: 100, analysisId: id });
          clearInterval(interval);
          res.end();
        } else if (doc.status === 'failed') {
          send({ step: 'error', message: doc.error || 'Analysis failed' });
          clearInterval(interval);
          res.end();
        }
      } catch {
        send({ step: 'error', message: 'Polling failed' });
        clearInterval(interval);
        res.end();
      }
    }, 800);

    req.on('close', () => clearInterval(interval));
  }
);

// GET /api/analyse/latest
router.get(
  '/latest',
  verifyJWT,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const analysis = await Analysis.findOne({
        userId: req.user!.id,
        status: 'complete',
      }).sort({ createdAt: -1 }).lean();

      if (!analysis) {
        res.status(404).json({ error: 'No completed analysis found' });
        return;
      }
      res.json(analysis);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Fetch failed';
      res.status(500).json({ error: message });
    }
  }
);

export default router;

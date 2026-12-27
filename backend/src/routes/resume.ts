import { Router, Request, Response } from 'express';
import multer from 'multer';
import { verifyJWT } from '../middleware/auth';
import { parseResume } from '../lib/resumeParser';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

// POST /api/resume/parse-links
router.post(
  '/parse-links',
  verifyJWT,
  upload.single('resume'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      console.log('📂 Incoming resume upload request:', req.file?.originalname);
      if (!req.file) {
        res.status(400).json({ error: 'No PDF file uploaded' });
        return;
      }

      const result = await parseResume(req.file.buffer);

      res.json({
        links: {
          github:          result.links.github.url ? result.links.github : null,
          linkedin:        result.links.linkedin.url ? result.links.linkedin : null,
          leetcode:        result.links.leetcode.url ? result.links.leetcode : null,
          portfolio:       result.links.portfolio.url ? result.links.portfolio : null,
          parseWarnings:   result.parseWarnings,
          annotationLinks: result.annotationLinks,
        },
        name:      result.name,
        email:     result.email,
        phone:     result.phone,
        techStack: result.techStack,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Resume parsing failed';
      res.status(500).json({ error: message });
    }
  }
);

export default router;

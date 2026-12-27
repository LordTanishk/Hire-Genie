import { Router, Response } from "express";
import { authMiddleware } from "../middleware/authMiddleware";
import { analyseJD } from "../services/jdEngine";
import { generateInterviewQuestions } from "../services/interviewEngine";
import { Analysis } from "../models/Analysis";

const router = Router();

/**
 * @route POST /api/tools/jd-analyse
 * @desc Tailors resume to a specific JD
 */
router.post("/jd-analyse", authMiddleware, async (req: any, res: Response): Promise<void> => {
  try {
    const { jdText, analysisId } = req.body;
    if (!jdText) { res.status(400).json({ error: "JD text is required" }); return; }

    const analysis = await Analysis.findById(analysisId);

    if (!analysis) { res.status(404).json({ error: "Analysis not found" }); return; }

    const result = await analyseJD(analysis.skills, jdText);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: "JD Analysis failed", details: err.message });
  }
});

/**
 * @route POST /api/tools/interview-prep
 * @desc Generates mock interview questions
 */
router.post("/interview-prep", authMiddleware, async (req: any, res: Response): Promise<void> => {
  try {
    const { analysisId } = req.body;
    const analysis = await Analysis.findById(analysisId);

    if (!analysis) { res.status(404).json({ error: "Analysis not found" }); return; }

    const questions = await generateInterviewQuestions(analysis.skills);
    res.json(questions);
  } catch (err: any) {
    res.status(500).json({ error: "Interview prep failed", details: err.message });
  }
});

export default router;


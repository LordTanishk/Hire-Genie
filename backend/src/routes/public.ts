import { Router, Response, Request } from "express";
import { Analysis } from "../models/Analysis";

const router = Router();

/**
 * @route GET /api/public/scorecard/:id
 * @desc Publicly fetches a scorecard summary
 */
router.get("/scorecard/:id", async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    const analysis = await Analysis.findById(id)
      .populate('userId', 'name username')
      .select('compositeScore technicalScore hrScore profileScore skills hiringSignal userId');

    if (!analysis) { res.status(404).json({ error: "Scorecard not found" }); return; }

    res.json({
      ...analysis.toObject(),
      // Flatten populated user to match previous API structure if needed
      user: analysis.userId 
    });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to fetch scorecard", details: err.message });
  }
});

export default router;


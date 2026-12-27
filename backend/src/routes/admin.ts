import { Router, Request, Response } from 'express';
import { Analytics } from '../models/Analytics';

const router = Router();

// GET /api/admin/metrics
router.get('/metrics', async (_req: Request, res: Response): Promise<void> => {
  try {
    const metrics = await Analytics.aggregate([
      {
        $group: {
          _id: '$event',
          count: { $sum: 1 },
          lastOccurrence: { $max: '$timestamp' },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    const formattedMetrics = metrics.reduce((acc, curr) => {
      acc[curr._id] = { count: curr.count, lastOccurrence: curr.lastOccurrence };
      return acc;
    }, {} as Record<string, any>);

    res.json({
      success: true,
      totalEvents: metrics.reduce((sum, m) => sum + m.count, 0),
      breakdown: formattedMetrics,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch metrics';
    res.status(500).json({ error: message });
  }
});

export default router;

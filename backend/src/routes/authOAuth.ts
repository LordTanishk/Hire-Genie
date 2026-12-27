import { Router, Request, Response } from 'express';
import passport from 'passport';
import jwt from 'jsonwebtoken';
import { IUser } from '../models/User';

const router = Router();

function signToken(user: IUser): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET not configured');
  return jwt.sign(
    { id: user._id.toString(), email: user.email, username: user.username },
    secret,
    { expiresIn: '7d' }
  );
}

const frontendUrl = () => process.env.FRONTEND_URL || 'http://localhost:5173';

// ── GitHub OAuth ─────────────────────────────────────────────────────────────
router.get('/github', passport.authenticate('github'));

router.get(
  '/github/callback',
  passport.authenticate('github', { session: false, failureRedirect: '/login' }),
  (req: Request, res: Response) => {
    try {
      const user = req.user as IUser;
      const token = signToken(user);
      res.redirect(`${frontendUrl()}/oauth-callback?token=${token}`);
    } catch {
      res.redirect(`${frontendUrl()}/login?error=oauth_failed`);
    }
  }
);

// ── LinkedIn OAuth ───────────────────────────────────────────────────────────
router.get('/linkedin', passport.authenticate('linkedin'));

router.get(
  '/linkedin/callback',
  passport.authenticate('linkedin', { session: false, failureRedirect: '/login' }),
  (req: Request, res: Response) => {
    try {
      const user = req.user as IUser;
      const token = signToken(user);
      res.redirect(`${frontendUrl()}/oauth-callback?token=${token}`);
    } catch {
      res.redirect(`${frontendUrl()}/login?error=oauth_failed`);
    }
  }
);

export default router;
